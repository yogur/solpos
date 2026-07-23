import type { CivilDate } from "./delta-t.js";
import { estimateDeltaTSeconds } from "./delta-t.js";
import { resolveCivilDayBounds } from "./civil-day.js";
import { calculateGeocentricAndApparentStages } from "./geocentric.js";
import { calculateHeliocentricStages } from "./heliocentric.js";
import { degreesToRadians, normalizeDayFraction, normalizeDegrees } from "./math.js";
import { SolarCalculationError } from "./position.js";
import type {
  AppliedTimeScales,
  GeographicCoordinates,
  TimeScaleOptions,
  UtcInstant,
} from "./position.js";
import { calculateJulianTime } from "./time.js";

const MILLISECONDS_PER_DAY = 86_400_000;
const SECONDS_PER_DAY = 86_400;

const standardHorizonElevations = {
  "sunrise-sunset": -0.8333,
  "civil-twilight": -6,
  "nautical-twilight": -12,
  "astronomical-twilight": -18,
} as const;

export type StandardSolarHorizon = keyof typeof standardHorizonElevations;

export interface CustomSolarHorizon {
  readonly elevationDegrees: number;
}

export type SolarHorizon = StandardSolarHorizon | CustomSolarHorizon;

export interface DailySolarEventsInput {
  readonly date: CivilDate;
  readonly timeZone: string;
  readonly location: GeographicCoordinates;
  readonly timeScales?: TimeScaleOptions;
  readonly horizons: readonly SolarHorizon[];
}

export type HorizonCrossingOutcome =
  | {
      readonly kind: "crossings";
      readonly ascending: UtcInstant;
      readonly descending: UtcInstant;
    }
  | {
      readonly kind: "ascending-only";
      readonly ascending: UtcInstant;
    }
  | {
      readonly kind: "descending-only";
      readonly descending: UtcInstant;
    }
  | {
      readonly kind: "never-above";
    }
  | {
      readonly kind: "never-below";
    };

export interface DailyHorizonEvents {
  readonly horizon: SolarHorizon;
  readonly elevationDegrees: number;
  readonly outcome: HorizonCrossingOutcome;
}

export interface DailySolarEvents {
  readonly transit: UtcInstant;
  readonly horizons: readonly DailyHorizonEvents[];
  readonly timeScales: AppliedTimeScales;
}

interface ValidatedHorizon {
  readonly horizon: SolarHorizon;
  readonly elevationDegrees: number;
}

interface UtcDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

interface HorizonCycleEvents {
  readonly kind?: "never-above" | "never-below";
  readonly ascendingEpochMilliseconds?: number;
  readonly descendingEpochMilliseconds?: number;
}

interface EventCycle {
  readonly transitEpochMilliseconds: number;
  readonly horizons: readonly HorizonCycleEvents[];
}

function requireRecord(value: unknown, name: string): asserts value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError(`${name} must be an object`);
  }
}

function requireFiniteNumber(value: unknown, name: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }
}

function requireFiniteCalculation(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new SolarCalculationError(`${name} could not be calculated from finite inputs`);
  }
}

function validateLocation(value: unknown): GeographicCoordinates {
  requireRecord(value, "location");
  const { latitudeDegrees, longitudeDegrees } = value;
  requireFiniteNumber(latitudeDegrees, "location.latitudeDegrees");
  requireFiniteNumber(longitudeDegrees, "location.longitudeDegrees");

  if (latitudeDegrees <= -90 || latitudeDegrees >= 90) {
    throw new RangeError("location.latitudeDegrees must be greater than -90 and less than 90");
  }

  if (longitudeDegrees < -180 || longitudeDegrees > 180) {
    throw new RangeError("location.longitudeDegrees must be from -180 through 180");
  }

  return {
    latitudeDegrees,
    longitudeDegrees: longitudeDegrees === 180 ? -180 : longitudeDegrees,
  };
}

function validateHorizons(value: unknown): readonly ValidatedHorizon[] {
  if (!Array.isArray(value)) {
    throw new TypeError("horizons must be an array");
  }

  return value.map((horizon, index) => {
    if (typeof horizon === "string") {
      const elevationDegrees = standardHorizonElevations[horizon as StandardSolarHorizon];

      if (elevationDegrees === undefined) {
        throw new RangeError(`horizons[${index}] must be a supported standard horizon`);
      }

      return { horizon: horizon as StandardSolarHorizon, elevationDegrees };
    }

    requireRecord(horizon, `horizons[${index}]`);
    const elevationDegrees = horizon.elevationDegrees;
    requireFiniteNumber(elevationDegrees, `horizons[${index}].elevationDegrees`);

    if (elevationDegrees <= -90 || elevationDegrees >= 90) {
      throw new RangeError(
        `horizons[${index}].elevationDegrees must be greater than -90 and less than 90`,
      );
    }

    return {
      horizon: { elevationDegrees },
      elevationDegrees,
    };
  });
}

function resolveTimeScales(value: unknown, date: CivilDate): AppliedTimeScales {
  if (value !== undefined) {
    requireRecord(value, "timeScales");
  }

  const timeScales = value ?? {};
  const suppliedDeltaT = timeScales.deltaTSeconds;
  const suppliedUt1MinusUtc = timeScales.ut1MinusUtcSeconds;
  const deltaTSeconds =
    suppliedDeltaT === undefined ? estimateDeltaTSeconds({ date }) : suppliedDeltaT;
  const ut1MinusUtcSeconds = suppliedUt1MinusUtc === undefined ? 0 : suppliedUt1MinusUtc;
  requireFiniteNumber(deltaTSeconds, "timeScales.deltaTSeconds");
  requireFiniteNumber(ut1MinusUtcSeconds, "timeScales.ut1MinusUtcSeconds");

  return {
    deltaTSeconds,
    deltaTSource: suppliedDeltaT === undefined ? "estimated" : "supplied",
    ut1MinusUtcSeconds,
    ut1MinusUtcSource: suppliedUt1MinusUtc === undefined ? "default" : "supplied",
  };
}

function utcDateAtEpochMilliseconds(epochMilliseconds: number): UtcDate {
  const date = new Date(epochMilliseconds);

  if (Number.isNaN(date.getTime())) {
    throw new SolarCalculationError("event day could not be represented as a UTC calendar date");
  }

  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

function utcMidnightEpochMilliseconds(date: UtcDate): number {
  const result = new Date(0);
  result.setUTCHours(0, 0, 0, 0);
  result.setUTCFullYear(date.year, date.month - 1, date.day);
  return result.getTime();
}

function normalizeEventHourAngleDegrees(value: number): number {
  const normalized = normalizeDegrees(value);
  return normalized > 180 ? normalized - 360 : normalized;
}

function interpolationDifferenceDegrees(value: number): number {
  return Math.abs(value) > 2 ? normalizeDegrees(value) : value;
}

function interpolateDegrees(
  before: number,
  current: number,
  after: number,
  dayFraction: number,
): number {
  const firstDifference = interpolationDifferenceDegrees(current - before);
  const secondDifference = interpolationDifferenceDegrees(after - current);
  const secondOrderDifference = secondDifference - firstDifference;

  return (
    current +
    (dayFraction * (firstDifference + secondDifference + secondOrderDifference * dayFraction)) / 2
  );
}

function calculateCoordinatesAtTtMidnight(date: UtcDate): {
  readonly rightAscensionDegrees: number;
  readonly declinationDegrees: number;
} {
  const julianTime = calculateJulianTime(utcMidnightEpochMilliseconds(date), {
    deltaTSeconds: 0,
    ut1MinusUtcSeconds: 0,
  });
  const heliocentric = calculateHeliocentricStages(julianTime.julianEphemerisMillennium);
  const geocentric = calculateGeocentricAndApparentStages({ heliocentric, julianTime });

  return {
    rightAscensionDegrees: geocentric.rightAscensionDegrees,
    declinationDegrees: geocentric.declinationDegrees,
  };
}

function calculateSiderealTimeAtUt1Midnight(date: UtcDate, timeScales: AppliedTimeScales): number {
  const julianTime = calculateJulianTime(utcMidnightEpochMilliseconds(date), {
    deltaTSeconds: timeScales.deltaTSeconds,
    ut1MinusUtcSeconds: 0,
  });
  const heliocentric = calculateHeliocentricStages(julianTime.julianEphemerisMillennium);

  return calculateGeocentricAndApparentStages({ heliocentric, julianTime })
    .apparentSiderealTimeDegrees;
}

function eventEpochMilliseconds(
  ut1DayStartEpochMilliseconds: number,
  ut1DayFraction: number,
  ut1MinusUtcSeconds: number,
): number {
  const epochMilliseconds = Math.round(
    ut1DayStartEpochMilliseconds +
      ut1DayFraction * MILLISECONDS_PER_DAY -
      ut1MinusUtcSeconds * 1_000,
  );
  requireFiniteCalculation(epochMilliseconds, "event epochMilliseconds");

  if (!Number.isSafeInteger(epochMilliseconds)) {
    throw new SolarCalculationError("event epochMilliseconds is outside the safe integer range");
  }

  return epochMilliseconds;
}

function calculateHorizonCycleEvents(
  elevationDegrees: number,
  transitDayFraction: number,
  siderealTimeDegrees: number,
  rightAscensionsDegrees: readonly [number, number, number],
  declinationsDegrees: readonly [number, number, number],
  location: GeographicCoordinates,
  timeScales: AppliedTimeScales,
  ut1DayStartEpochMilliseconds: number,
): HorizonCycleEvents {
  const latitudeRadians = degreesToRadians(location.latitudeDegrees);
  const declinationRadians = degreesToRadians(declinationsDegrees[1]);
  const horizonRadians = degreesToRadians(elevationDegrees);
  const q =
    (Math.sin(horizonRadians) - Math.sin(latitudeRadians) * Math.sin(declinationRadians)) /
    (Math.cos(latitudeRadians) * Math.cos(declinationRadians));
  requireFiniteCalculation(q, "horizon crossing argument");

  if (q >= 1) {
    return { kind: "never-above" };
  }

  if (q <= -1) {
    return { kind: "never-below" };
  }

  const hourAngleDegrees = (Math.acos(q) * 180) / Math.PI;
  const ascendingDayFraction = transitDayFraction - hourAngleDegrees / 360;
  const descendingDayFraction = transitDayFraction + hourAngleDegrees / 360;
  const calculateCrossingDayFraction = (dayFraction: number): number => {
    const normalizedDayFraction = normalizeDayFraction(dayFraction);
    const interpolatedRightAscensionDegrees = interpolateDegrees(
      rightAscensionsDegrees[0],
      rightAscensionsDegrees[1],
      rightAscensionsDegrees[2],
      normalizedDayFraction + timeScales.deltaTSeconds / SECONDS_PER_DAY,
    );
    const interpolatedDeclinationDegrees = interpolateDegrees(
      declinationsDegrees[0],
      declinationsDegrees[1],
      declinationsDegrees[2],
      normalizedDayFraction + timeScales.deltaTSeconds / SECONDS_PER_DAY,
    );
    const hourAngleRadians = degreesToRadians(
      normalizeEventHourAngleDegrees(
        siderealTimeDegrees +
          360.985647 * normalizedDayFraction +
          location.longitudeDegrees -
          interpolatedRightAscensionDegrees,
      ),
    );
    const altitudeDegrees =
      (Math.asin(
        Math.sin(latitudeRadians) * Math.sin(degreesToRadians(interpolatedDeclinationDegrees)) +
          Math.cos(latitudeRadians) *
            Math.cos(degreesToRadians(interpolatedDeclinationDegrees)) *
            Math.cos(hourAngleRadians),
      ) *
        180) /
      Math.PI;
    const denominator =
      360 *
      Math.cos(degreesToRadians(interpolatedDeclinationDegrees)) *
      Math.cos(latitudeRadians) *
      Math.sin(hourAngleRadians);
    requireFiniteCalculation(altitudeDegrees, "interpolated horizon altitude");

    if (denominator === 0 || !Number.isFinite(denominator)) {
      throw new SolarCalculationError("horizon crossing correction denominator is not finite");
    }

    return dayFraction + (altitudeDegrees - elevationDegrees) / denominator;
  };

  return {
    ascendingEpochMilliseconds: eventEpochMilliseconds(
      ut1DayStartEpochMilliseconds,
      calculateCrossingDayFraction(ascendingDayFraction),
      timeScales.ut1MinusUtcSeconds,
    ),
    descendingEpochMilliseconds: eventEpochMilliseconds(
      ut1DayStartEpochMilliseconds,
      calculateCrossingDayFraction(descendingDayFraction),
      timeScales.ut1MinusUtcSeconds,
    ),
  };
}

function calculateEventCycle(
  date: UtcDate,
  location: GeographicCoordinates,
  timeScales: AppliedTimeScales,
  horizons: readonly ValidatedHorizon[],
): EventCycle {
  const ut1DayStartEpochMilliseconds = utcMidnightEpochMilliseconds(date);
  const previousDate = utcDateAtEpochMilliseconds(
    ut1DayStartEpochMilliseconds - MILLISECONDS_PER_DAY,
  );
  const nextDate = utcDateAtEpochMilliseconds(ut1DayStartEpochMilliseconds + MILLISECONDS_PER_DAY);
  const coordinates = [
    calculateCoordinatesAtTtMidnight(previousDate),
    calculateCoordinatesAtTtMidnight(date),
    calculateCoordinatesAtTtMidnight(nextDate),
  ] as const;
  const rightAscensionsDegrees = coordinates.map(
    ({ rightAscensionDegrees }) => rightAscensionDegrees,
  ) as [number, number, number];
  const declinationsDegrees = coordinates.map(({ declinationDegrees }) => declinationDegrees) as [
    number,
    number,
    number,
  ];
  const siderealTimeDegrees = calculateSiderealTimeAtUt1Midnight(date, timeScales);
  const transitDayFraction = normalizeDayFraction(
    (rightAscensionsDegrees[1] - location.longitudeDegrees - siderealTimeDegrees) / 360,
  );
  const interpolatedRightAscensionDegrees = interpolateDegrees(
    rightAscensionsDegrees[0],
    rightAscensionsDegrees[1],
    rightAscensionsDegrees[2],
    transitDayFraction + timeScales.deltaTSeconds / SECONDS_PER_DAY,
  );
  const transitHourAngleDegrees = normalizeEventHourAngleDegrees(
    siderealTimeDegrees +
      360.985647 * transitDayFraction +
      location.longitudeDegrees -
      interpolatedRightAscensionDegrees,
  );
  const correctedTransitDayFraction = transitDayFraction - transitHourAngleDegrees / 360;

  return {
    transitEpochMilliseconds: eventEpochMilliseconds(
      ut1DayStartEpochMilliseconds,
      correctedTransitDayFraction,
      timeScales.ut1MinusUtcSeconds,
    ),
    horizons: horizons.map(({ elevationDegrees }) =>
      calculateHorizonCycleEvents(
        elevationDegrees,
        transitDayFraction,
        siderealTimeDegrees,
        rightAscensionsDegrees,
        declinationsDegrees,
        location,
        timeScales,
        ut1DayStartEpochMilliseconds,
      ),
    ),
  };
}

function isWithinCivilDay(epochMilliseconds: number, start: number, end: number): boolean {
  return epochMilliseconds >= start && epochMilliseconds < end;
}

function eventCyclesForCivilDay(
  startEpochMilliseconds: number,
  endEpochMilliseconds: number,
  ut1MinusUtcSeconds: number,
  location: GeographicCoordinates,
  timeScales: AppliedTimeScales,
  horizons: readonly ValidatedHorizon[],
): readonly EventCycle[] {
  const firstDate = utcDateAtEpochMilliseconds(startEpochMilliseconds + ut1MinusUtcSeconds * 1_000);
  const lastDate = utcDateAtEpochMilliseconds(endEpochMilliseconds + ut1MinusUtcSeconds * 1_000);
  const firstEpochMilliseconds = utcMidnightEpochMilliseconds(firstDate) - MILLISECONDS_PER_DAY;
  const lastEpochMilliseconds = utcMidnightEpochMilliseconds(lastDate) + MILLISECONDS_PER_DAY;
  const cycles: EventCycle[] = [];

  for (
    let epochMilliseconds = firstEpochMilliseconds;
    epochMilliseconds <= lastEpochMilliseconds;
    epochMilliseconds += MILLISECONDS_PER_DAY
  ) {
    cycles.push(
      calculateEventCycle(
        utcDateAtEpochMilliseconds(epochMilliseconds),
        location,
        timeScales,
        horizons,
      ),
    );
  }

  return cycles;
}

function onlyEventInCivilDay(
  epochMilliseconds: readonly number[],
  kind: string,
): number | undefined {
  if (epochMilliseconds.length > 1) {
    throw new RangeError(`the selected civil day contains multiple ${kind} events`);
  }

  return epochMilliseconds[0];
}

export function calculateDailySolarEvents(input: DailySolarEventsInput): DailySolarEvents {
  requireRecord(input, "input");
  const date = input.date;
  const { startEpochMilliseconds, endEpochMilliseconds } = resolveCivilDayBounds(
    date,
    input.timeZone,
  );
  const location = validateLocation(input.location);
  const timeScales = resolveTimeScales(input.timeScales, date);
  const horizons = validateHorizons(input.horizons);
  const cycles = eventCyclesForCivilDay(
    startEpochMilliseconds,
    endEpochMilliseconds,
    timeScales.ut1MinusUtcSeconds,
    location,
    timeScales,
    horizons,
  );
  const transitEpochMilliseconds = onlyEventInCivilDay(
    cycles
      .map(({ transitEpochMilliseconds: value }) => value)
      .filter((value) => isWithinCivilDay(value, startEpochMilliseconds, endEpochMilliseconds)),
    "solar transit",
  );

  if (transitEpochMilliseconds === undefined) {
    throw new RangeError("the selected civil day does not contain a solar transit");
  }

  const transitCycle = cycles.find(
    ({ transitEpochMilliseconds: value }) => value === transitEpochMilliseconds,
  );

  if (transitCycle === undefined) {
    throw new SolarCalculationError(
      "the selected solar transit could not be matched to its event cycle",
    );
  }

  return {
    transit: { epochMilliseconds: transitEpochMilliseconds },
    horizons: horizons.map(({ horizon, elevationDegrees }, index) => {
      const ascendingEpochMilliseconds = onlyEventInCivilDay(
        cycles
          .map(({ horizons: cycleHorizons }) => cycleHorizons[index]?.ascendingEpochMilliseconds)
          .filter(
            (value): value is number =>
              value !== undefined &&
              isWithinCivilDay(value, startEpochMilliseconds, endEpochMilliseconds),
          ),
        "ascending horizon crossing",
      );
      const descendingEpochMilliseconds = onlyEventInCivilDay(
        cycles
          .map(({ horizons: cycleHorizons }) => cycleHorizons[index]?.descendingEpochMilliseconds)
          .filter(
            (value): value is number =>
              value !== undefined &&
              isWithinCivilDay(value, startEpochMilliseconds, endEpochMilliseconds),
          ),
        "descending horizon crossing",
      );
      let outcome: HorizonCrossingOutcome;

      if (ascendingEpochMilliseconds !== undefined && descendingEpochMilliseconds !== undefined) {
        outcome = {
          kind: "crossings",
          ascending: { epochMilliseconds: ascendingEpochMilliseconds },
          descending: { epochMilliseconds: descendingEpochMilliseconds },
        };
      } else if (ascendingEpochMilliseconds !== undefined) {
        outcome = {
          kind: "ascending-only",
          ascending: { epochMilliseconds: ascendingEpochMilliseconds },
        };
      } else if (descendingEpochMilliseconds !== undefined) {
        outcome = {
          kind: "descending-only",
          descending: { epochMilliseconds: descendingEpochMilliseconds },
        };
      } else {
        const nonCrossingKind = transitCycle.horizons[index]?.kind;

        if (nonCrossingKind === undefined) {
          throw new SolarCalculationError(
            "regular horizon crossings fell outside the selected civil day",
          );
        }

        outcome = { kind: nonCrossingKind };
      }

      return { horizon, elevationDegrees, outcome };
    }),
    timeScales,
  };
}

import { estimateDeltaTSeconds } from "./delta-t.js";
import { calculateGeocentricAndApparentStages } from "./geocentric.js";
import { calculateHeliocentricStages } from "./heliocentric.js";
import { degreesToRadians } from "./math.js";
import { calculateJulianTime } from "./time.js";
import { calculateTopocentricStages } from "./topocentric.js";

const MINIMUM_SUPPORTED_YEAR = -2_000;
const MAXIMUM_SUPPORTED_YEAR = 6_000;

export interface UtcInstant {
  readonly epochMilliseconds: number;
}

export interface GeographicCoordinates {
  readonly latitudeDegrees: number;
  readonly longitudeDegrees: number;
}

export interface PositionObserver extends GeographicCoordinates {
  readonly elevationMeters: number;
}

export interface AtmosphericConditions {
  readonly pressureMillibars: number;
  readonly temperatureCelsius: number;
}

export interface TimeScaleOptions {
  readonly deltaTSeconds?: number;
  readonly ut1MinusUtcSeconds?: number;
}

export interface AppliedTimeScales {
  readonly deltaTSeconds: number;
  readonly deltaTSource: "estimated" | "supplied";
  readonly ut1MinusUtcSeconds: number;
  readonly ut1MinusUtcSource: "default" | "supplied";
}

export interface SolarPositionInput {
  readonly instant: UtcInstant;
  readonly observer: PositionObserver;
  readonly timeScales?: TimeScaleOptions;
  readonly atmosphere?: AtmosphericConditions;
}

export interface ApparentSolarPosition {
  readonly elevationDegrees: number;
  readonly zenithDegrees: number;
  readonly refractionCorrectionDegrees: number;
}

export interface SolarPosition {
  readonly azimuthDegrees: number;
  readonly elevationDegrees: number;
  readonly zenithDegrees: number;
  readonly apparent?: ApparentSolarPosition;
  readonly timeScales: AppliedTimeScales;
}

export class SolarCalculationError extends Error {
  readonly code = "NUMERICAL_FAILURE" as const;

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "SolarCalculationError";
  }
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

function validateInstant(value: unknown): {
  readonly epochMilliseconds: number;
  readonly date: Date;
} {
  requireRecord(value, "instant");
  const epochMilliseconds = value.epochMilliseconds;
  requireFiniteNumber(epochMilliseconds, "instant.epochMilliseconds");

  if (!Number.isSafeInteger(epochMilliseconds)) {
    throw new RangeError("instant.epochMilliseconds must be a safe integer");
  }

  const date = new Date(epochMilliseconds);

  if (Number.isNaN(date.getTime())) {
    throw new RangeError("instant.epochMilliseconds must be a valid ECMAScript instant");
  }

  const year = date.getUTCFullYear();

  if (year < MINIMUM_SUPPORTED_YEAR || year > MAXIMUM_SUPPORTED_YEAR) {
    throw new RangeError("instant.epochMilliseconds is outside the supported year range");
  }

  return { epochMilliseconds, date };
}

function validateObserver(value: unknown): PositionObserver {
  requireRecord(value, "observer");
  const { latitudeDegrees, longitudeDegrees, elevationMeters } = value;
  requireFiniteNumber(latitudeDegrees, "observer.latitudeDegrees");
  requireFiniteNumber(longitudeDegrees, "observer.longitudeDegrees");
  requireFiniteNumber(elevationMeters, "observer.elevationMeters");

  if (latitudeDegrees <= -90 || latitudeDegrees >= 90) {
    throw new RangeError("observer.latitudeDegrees must be greater than -90 and less than 90");
  }

  if (longitudeDegrees < -180 || longitudeDegrees > 180) {
    throw new RangeError("observer.longitudeDegrees must be from -180 through 180");
  }

  return { latitudeDegrees, longitudeDegrees, elevationMeters };
}

function validateAtmosphere(value: unknown): AtmosphericConditions {
  requireRecord(value, "atmosphere");
  const { pressureMillibars, temperatureCelsius } = value;
  requireFiniteNumber(pressureMillibars, "atmosphere.pressureMillibars");
  requireFiniteNumber(temperatureCelsius, "atmosphere.temperatureCelsius");

  if (pressureMillibars < 0) {
    throw new RangeError("atmosphere.pressureMillibars must be greater than or equal to zero");
  }

  if (temperatureCelsius <= -273) {
    throw new RangeError("atmosphere.temperatureCelsius must be greater than -273");
  }

  return { pressureMillibars, temperatureCelsius };
}

function resolveTimeScales(value: unknown, date: Date): AppliedTimeScales {
  if (value !== undefined) {
    requireRecord(value, "timeScales");
  }

  const timeScales = value ?? {};
  const suppliedDeltaT = timeScales.deltaTSeconds;
  const suppliedUt1MinusUtc = timeScales.ut1MinusUtcSeconds;
  const deltaTSeconds =
    suppliedDeltaT === undefined
      ? estimateDeltaTSeconds({
          date: {
            year: date.getUTCFullYear(),
            month: date.getUTCMonth() + 1,
            day: date.getUTCDate(),
          },
        })
      : suppliedDeltaT;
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

function calculateRefractionCorrectionDegrees(
  elevationDegrees: number,
  atmosphere: AtmosphericConditions,
): number {
  if (elevationDegrees < 0) {
    return 0;
  }

  return (
    (atmosphere.pressureMillibars / 1010) *
    (283 / (273 + atmosphere.temperatureCelsius)) *
    (1.02 / (60 * Math.tan(degreesToRadians(elevationDegrees + 10.3 / (elevationDegrees + 5.11)))))
  );
}

function requireFiniteCalculation(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new SolarCalculationError(`${name} could not be calculated from finite inputs`);
  }
}

export function calculateSolarPosition(input: SolarPositionInput): SolarPosition {
  requireRecord(input, "input");
  const instant = validateInstant(input.instant);
  const observer = validateObserver(input.observer);
  const timeScales = resolveTimeScales(input.timeScales, instant.date);
  const atmosphere =
    input.atmosphere === undefined ? undefined : validateAtmosphere(input.atmosphere);
  const julianTime = calculateJulianTime(instant.epochMilliseconds, timeScales);
  const heliocentric = calculateHeliocentricStages(julianTime.julianEphemerisMillennium);
  const geocentric = calculateGeocentricAndApparentStages({ heliocentric, julianTime });
  const topocentric = calculateTopocentricStages({
    ...observer,
    apparentSiderealTimeDegrees: geocentric.apparentSiderealTimeDegrees,
    rightAscensionDegrees: geocentric.rightAscensionDegrees,
    declinationDegrees: geocentric.declinationDegrees,
    radiusVectorAstronomicalUnits: heliocentric.radiusVectorAstronomicalUnits,
  });
  const elevationDegrees = topocentric.elevationDegrees;
  const zenithDegrees = 90 - elevationDegrees;
  requireFiniteCalculation(topocentric.azimuthDegrees, "azimuthDegrees");
  requireFiniteCalculation(elevationDegrees, "elevationDegrees");
  requireFiniteCalculation(zenithDegrees, "zenithDegrees");

  if (atmosphere === undefined) {
    return {
      azimuthDegrees: topocentric.azimuthDegrees,
      elevationDegrees,
      zenithDegrees,
      timeScales,
    };
  }

  const refractionCorrectionDegrees = calculateRefractionCorrectionDegrees(
    elevationDegrees,
    atmosphere,
  );
  const apparentElevationDegrees = elevationDegrees + refractionCorrectionDegrees;
  const apparentZenithDegrees = 90 - apparentElevationDegrees;
  requireFiniteCalculation(refractionCorrectionDegrees, "refractionCorrectionDegrees");
  requireFiniteCalculation(apparentElevationDegrees, "apparent.elevationDegrees");
  requireFiniteCalculation(apparentZenithDegrees, "apparent.zenithDegrees");

  return {
    azimuthDegrees: topocentric.azimuthDegrees,
    elevationDegrees,
    zenithDegrees,
    apparent: {
      elevationDegrees: apparentElevationDegrees,
      zenithDegrees: apparentZenithDegrees,
      refractionCorrectionDegrees,
    },
    timeScales,
  };
}

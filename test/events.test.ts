import { describe, expect, it } from "vitest";

import { resolveCivilDayBounds } from "../src/civil-day.js";
import { calculateGeocentricAndApparentStages } from "../src/geocentric.js";
import { calculateHeliocentricStages } from "../src/heliocentric.js";
import { calculateDailySolarEvents } from "../src/index.js";
import { calculateJulianTime } from "../src/time.js";

const publishedLocation = {
  latitudeDegrees: 39.742476,
  longitudeDegrees: -105.1786,
} as const;

function expectMillisecondsClose(
  actual: number,
  expected: number,
  toleranceMilliseconds = 20,
): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(toleranceMilliseconds);
}

function expectWithinCivilDay(epochMilliseconds: number, start: number, end: number): void {
  expect(epochMilliseconds).toBeGreaterThanOrEqual(start);
  expect(epochMilliseconds).toBeLessThan(end);
  expect(Number.isInteger(epochMilliseconds)).toBe(true);
}

describe("daily solar events", () => {
  it("matches the published transit and sunrise-sunset checkpoint", () => {
    const result = calculateDailySolarEvents({
      date: { year: 2003, month: 10, day: 17 },
      timeZone: "-07:00",
      location: publishedLocation,
      timeScales: { deltaTSeconds: 67, ut1MinusUtcSeconds: 0 },
      horizons: ["sunrise-sunset"],
    });

    expectMillisecondsClose(
      result.transit.epochMilliseconds,
      Date.UTC(2003, 9, 17, 18, 46, 4, 970),
    );
    expect(result.timeScales).toEqual({
      deltaTSeconds: 67,
      deltaTSource: "supplied",
      ut1MinusUtcSeconds: 0,
      ut1MinusUtcSource: "supplied",
    });
    expect(result.horizons).toHaveLength(1);
    expect(result.horizons[0]?.elevationDegrees).toBe(-0.8333);
    expect(result.horizons[0]?.outcome.kind).toBe("crossings");

    const outcome = result.horizons[0]?.outcome;
    if (outcome?.kind !== "crossings") {
      throw new Error("expected sunrise-sunset crossings");
    }

    expectMillisecondsClose(
      outcome.ascending.epochMilliseconds,
      Date.UTC(2003, 9, 17, 13, 12, 43, 460),
    );
    expectMillisecondsClose(
      outcome.descending.epochMilliseconds,
      Date.UTC(2003, 9, 18, 0, 20, 19, 190),
    );

    const { startEpochMilliseconds, endEpochMilliseconds } = resolveCivilDayBounds(
      { year: 2003, month: 10, day: 17 },
      "-07:00",
    );
    expectWithinCivilDay(
      result.transit.epochMilliseconds,
      startEpochMilliseconds,
      endEpochMilliseconds,
    );
    expectWithinCivilDay(
      outcome.ascending.epochMilliseconds,
      startEpochMilliseconds,
      endEpochMilliseconds,
    );
    expectWithinCivilDay(
      outcome.descending.epochMilliseconds,
      startEpochMilliseconds,
      endEpochMilliseconds,
    );
  });

  it("preserves empty and duplicate horizon selections", () => {
    const input = {
      date: { year: 2026, month: 7, day: 17 },
      timeZone: "Asia/Beirut",
      location: { latitudeDegrees: 33.8938, longitudeDegrees: 35.5018 },
    } as const;

    expect(calculateDailySolarEvents({ ...input, horizons: [] }).horizons).toEqual([]);

    const duplicate = calculateDailySolarEvents({
      ...input,
      horizons: ["civil-twilight", "civil-twilight", { elevationDegrees: -16 }],
    });
    expect(duplicate.horizons.map(({ elevationDegrees }) => elevationDegrees)).toEqual([
      -6, -6, -16,
    ]);

    const standard = calculateDailySolarEvents({
      ...input,
      horizons: ["sunrise-sunset", "civil-twilight", "nautical-twilight", "astronomical-twilight"],
    });
    expect(standard.horizons.map(({ elevationDegrees }) => elevationDegrees)).toEqual([
      -0.8333, -6, -12, -18,
    ]);
  });

  it("treats the longitude endpoints as the same meridian", () => {
    const input = {
      date: { year: 2026, month: 7, day: 17 },
      timeZone: "UTC",
      location: { latitudeDegrees: 0, longitudeDegrees: -180 },
      horizons: ["sunrise-sunset"],
    } as const;

    expect(
      calculateDailySolarEvents({
        ...input,
        location: { ...input.location, longitudeDegrees: 180 },
      }),
    ).toEqual(calculateDailySolarEvents(input));
  });

  it("returns horizon-relative non-crossing outcomes", () => {
    const result = calculateDailySolarEvents({
      date: { year: 2026, month: 6, day: 21 },
      timeZone: "UTC",
      location: { latitudeDegrees: 80, longitudeDegrees: 0 },
      horizons: ["sunrise-sunset", { elevationDegrees: 89 }],
    });

    expect(result.horizons.map(({ outcome }) => outcome.kind)).toEqual([
      "never-below",
      "never-above",
    ]);
  });

  it("distinguishes single-direction crossings at civil-day boundaries", () => {
    const input = {
      date: { year: 2026, month: 3, day: 8 },
      timeZone: "America/New_York",
      location: { latitudeDegrees: 0, longitudeDegrees: 0 },
      horizons: [{ elevationDegrees: 30 }],
    } as const;

    const descendingOnly = calculateDailySolarEvents({
      ...input,
      location: { ...input.location, longitudeDegrees: 60 },
    });
    const ascendingOnly = calculateDailySolarEvents({
      ...input,
      location: { ...input.location, longitudeDegrees: 170 },
    });

    expect(descendingOnly.horizons[0]?.outcome.kind).toBe("descending-only");
    expect(ascendingOnly.horizons[0]?.outcome.kind).toBe("ascending-only");

    const bounds = resolveCivilDayBounds(input.date, input.timeZone);
    const descendingOutcome = descendingOnly.horizons[0]?.outcome;
    const ascendingOutcome = ascendingOnly.horizons[0]?.outcome;
    if (
      descendingOutcome?.kind !== "descending-only" ||
      ascendingOutcome?.kind !== "ascending-only"
    ) {
      throw new Error("expected one crossing in each selected direction");
    }

    expectWithinCivilDay(
      descendingOutcome.descending.epochMilliseconds,
      bounds.startEpochMilliseconds,
      bounds.endEpochMilliseconds,
    );
    expectWithinCivilDay(
      ascendingOutcome.ascending.epochMilliseconds,
      bounds.startEpochMilliseconds,
      bounds.endEpochMilliseconds,
    );
  });

  it("treats an exact daily maximum contact as a non-crossing", () => {
    const date = { year: 2026, month: 6, day: 21 } as const;
    const epochMilliseconds = Date.UTC(date.year, date.month - 1, date.day);
    const julianTime = calculateJulianTime(epochMilliseconds, {
      deltaTSeconds: 0,
      ut1MinusUtcSeconds: 0,
    });
    const heliocentric = calculateHeliocentricStages(julianTime.julianEphemerisMillennium);
    const { declinationDegrees } = calculateGeocentricAndApparentStages({
      heliocentric,
      julianTime,
    });
    const latitudeRadians = (80 * Math.PI) / 180;
    const declinationRadians = (declinationDegrees * Math.PI) / 180;
    const maximumElevationDegrees =
      (Math.asin(
        Math.sin(latitudeRadians) * Math.sin(declinationRadians) +
          Math.cos(latitudeRadians) * Math.cos(declinationRadians),
      ) *
        180) /
      Math.PI;
    const result = calculateDailySolarEvents({
      date,
      timeZone: "UTC",
      location: { latitudeDegrees: 80, longitudeDegrees: 0 },
      horizons: [{ elevationDegrees: maximumElevationDegrees }],
    });

    expect(result.horizons[0]?.outcome.kind).toBe("never-above");
  });

  it("rejects civil days that cannot fit the singular transit result", () => {
    expect(() =>
      calculateDailySolarEvents({
        date: { year: 1969, month: 9, day: 30 },
        timeZone: "Pacific/Kwajalein",
        location: { latitudeDegrees: 0, longitudeDegrees: 0 },
        horizons: [],
      }),
    ).toThrow(RangeError);
  });

  it("validates locations, horizons, and time-scale defaults", () => {
    const input = {
      date: { year: 2026, month: 7, day: 17 },
      timeZone: "UTC",
      location: { latitudeDegrees: 0, longitudeDegrees: 0 },
      horizons: [{ elevationDegrees: 0 }],
    } as const;

    const result = calculateDailySolarEvents(input);
    expect(result.timeScales.deltaTSource).toBe("estimated");
    expect(result.timeScales.ut1MinusUtcSource).toBe("default");
    expect(() =>
      calculateDailySolarEvents({
        ...input,
        location: { latitudeDegrees: 90, longitudeDegrees: 0 },
      }),
    ).toThrow(RangeError);
    expect(() =>
      calculateDailySolarEvents({ ...input, horizons: [{ elevationDegrees: -90 }] }),
    ).toThrow(RangeError);
    expect(() =>
      calculateDailySolarEvents({ ...input, timeScales: { deltaTSeconds: Number.NaN } }),
    ).toThrow(TypeError);
  });
});

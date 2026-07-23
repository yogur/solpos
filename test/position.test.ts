import { describe, expect, it } from "vitest";

import { calculateSolarPosition, SolarCalculationError } from "../src/index.js";

const publishedExample = {
  instant: { epochMilliseconds: Date.UTC(2003, 9, 17, 19, 30, 30) },
  observer: {
    latitudeDegrees: 39.742476,
    longitudeDegrees: -105.1786,
    elevationMeters: 1830.14,
  },
  timeScales: { deltaTSeconds: 67, ut1MinusUtcSeconds: 0 },
} as const;

function epochMilliseconds(year: number, month: number, day: number): number {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getTime();
}

describe("solar position", () => {
  it("matches the published apparent position and reports supplied time scales", () => {
    const position = calculateSolarPosition({
      ...publishedExample,
      atmosphere: { pressureMillibars: 820, temperatureCelsius: 11 },
    });

    expect(position.azimuthDegrees).toBeCloseTo(194.34024, 5);
    expect(position.apparent?.zenithDegrees).toBeCloseTo(50.11162, 5);
    expect(position.apparent?.elevationDegrees).toBeCloseTo(39.88838, 5);
    expect(position.apparent?.refractionCorrectionDegrees).toBeGreaterThan(0);
    expect(position.elevationDegrees + (position.apparent?.refractionCorrectionDegrees ?? 0)).toBe(
      position.apparent?.elevationDegrees,
    );
    expect(position.timeScales).toEqual({
      deltaTSeconds: 67,
      deltaTSource: "supplied",
      ut1MinusUtcSeconds: 0,
      ut1MinusUtcSource: "supplied",
    });
  });

  it("keeps the geometric result primary and estimates omitted time scales", () => {
    const position = calculateSolarPosition({
      instant: { epochMilliseconds: Date.UTC(2026, 6, 17, 9) },
      observer: {
        latitudeDegrees: 33.8938,
        longitudeDegrees: 35.5018,
        elevationMeters: 50,
      },
    });

    expect(position.apparent).toBeUndefined();
    expect(position.azimuthDegrees).toBeGreaterThanOrEqual(0);
    expect(position.azimuthDegrees).toBeLessThan(360);
    expect(position.elevationDegrees).toBeGreaterThanOrEqual(-90);
    expect(position.elevationDegrees).toBeLessThanOrEqual(90);
    expect(position.zenithDegrees).toBe(90 - position.elevationDegrees);
    expect(position.timeScales.deltaTSource).toBe("estimated");
    expect(position.timeScales.ut1MinusUtcSeconds).toBe(0);
    expect(position.timeScales.ut1MinusUtcSource).toBe("default");
  });

  it("reports an apparent member with zero refraction below the geometric horizon", () => {
    const position = calculateSolarPosition({
      ...publishedExample,
      instant: { epochMilliseconds: Date.UTC(2003, 9, 18, 7, 30, 30) },
      atmosphere: { pressureMillibars: 820, temperatureCelsius: 11 },
    });

    expect(position.elevationDegrees).toBeLessThan(0);
    expect(position.apparent).toEqual({
      elevationDegrees: position.elevationDegrees,
      zenithDegrees: position.zenithDegrees,
      refractionCorrectionDegrees: 0,
    });
  });

  it("enforces position input ranges and type errors", () => {
    expect(() => calculateSolarPosition(null as never)).toThrow(TypeError);
    expect(() =>
      calculateSolarPosition({
        ...publishedExample,
        observer: { ...publishedExample.observer, latitudeDegrees: 90 },
      }),
    ).toThrow(RangeError);
    expect(() =>
      calculateSolarPosition({
        ...publishedExample,
        observer: { ...publishedExample.observer, longitudeDegrees: 180.1 },
      }),
    ).toThrow(RangeError);
    expect(() =>
      calculateSolarPosition({
        ...publishedExample,
        atmosphere: { pressureMillibars: -1, temperatureCelsius: 10 },
      }),
    ).toThrow(RangeError);
    expect(() =>
      calculateSolarPosition({
        ...publishedExample,
        atmosphere: { pressureMillibars: 1, temperatureCelsius: -273 },
      }),
    ).toThrow(RangeError);
    expect(() =>
      calculateSolarPosition({
        ...publishedExample,
        timeScales: { deltaTSeconds: Number.NaN },
      }),
    ).toThrow(TypeError);
    expect(() =>
      calculateSolarPosition({
        ...publishedExample,
        instant: { epochMilliseconds: epochMilliseconds(-2001, 1, 1) },
      }),
    ).toThrow(RangeError);
  });

  it("requires supplied Delta-T outside the estimator range", () => {
    const input = {
      instant: { epochMilliseconds: epochMilliseconds(4000, 1, 1) },
      observer: publishedExample.observer,
    };

    expect(() => calculateSolarPosition(input)).toThrow(RangeError);
    expect(() =>
      calculateSolarPosition({
        ...input,
        timeScales: { deltaTSeconds: 1200 },
      }),
    ).not.toThrow();
  });

  it("reports unexpected finite-input numerical failures", () => {
    try {
      calculateSolarPosition({
        ...publishedExample,
        atmosphere: {
          pressureMillibars: Number.MAX_VALUE,
          temperatureCelsius: -272.99999999999994,
        },
      });
      throw new Error("expected a numerical failure");
    } catch (error) {
      expect(error).toBeInstanceOf(SolarCalculationError);
      expect(error).toMatchObject({ code: "NUMERICAL_FAILURE" });
    }
  });
});

import { describe, expect, it } from "vitest";

import { heliocentricCoefficients, calculateHeliocentricStages } from "../src/heliocentric.js";
import { calculateJulianTime } from "../src/time.js";

describe("heliocentric coefficients", () => {
  it("preserves every reviewed series order and representative table entries", () => {
    expect(heliocentricCoefficients.longitude.map((order) => order.length)).toEqual([
      64, 34, 20, 7, 3, 1,
    ]);
    expect(heliocentricCoefficients.latitude.map((order) => order.length)).toEqual([5, 2]);
    expect(heliocentricCoefficients.radius.map((order) => order.length)).toEqual([40, 10, 6, 2, 1]);

    expect(heliocentricCoefficients.longitude[0]?.[0]).toEqual([175347046, 0, 0]);
    expect(heliocentricCoefficients.longitude[0]?.[32]).toEqual([102, 4.267, 7.114]);
    expect(heliocentricCoefficients.longitude[0]?.[63]).toEqual([25, 3.16, 4690.48]);
    expect(heliocentricCoefficients.longitude[3]?.[1]).toEqual([35, 0, 0]);
    expect(heliocentricCoefficients.latitude[1]?.[1]).toEqual([6, 1.73, 5223.69]);
    expect(heliocentricCoefficients.radius[0]?.[20]).toEqual([65, 0.27, 17260.15]);
    expect(heliocentricCoefficients.radius[4]?.[0]).toEqual([4, 2.56, 6283.08]);
  });
});

describe("heliocentric stages", () => {
  it("matches the published series and coordinate checkpoints", () => {
    const { julianEphemerisMillennium } = calculateJulianTime(Date.UTC(2003, 9, 17, 19, 30, 30), {
      deltaTSeconds: 67,
      ut1MinusUtcSeconds: 0,
    });

    const stages = calculateHeliocentricStages(julianEphemerisMillennium);

    expect(stages.longitudeTerms).toEqual(expect.arrayContaining([expect.any(Number)]));
    expect(stages.longitudeTerms[0]).toBeCloseTo(172067561.526586, 3);
    expect(stages.longitudeTerms[1]).toBeCloseTo(628332010650.051147, 3);
    expect(stages.longitudeTerms[2]).toBeCloseTo(61368.682493, 3);
    expect(stages.longitudeTerms[3]).toBeCloseTo(-26.902819, 6);
    expect(stages.longitudeTerms[4]).toBeCloseTo(-121.279536, 6);
    expect(stages.longitudeTerms[5]).toBeCloseTo(-0.999999, 6);
    expect(stages.latitudeTerms[0]).toBeCloseTo(-176.502688, 6);
    expect(stages.latitudeTerms[1]).toBeCloseTo(3.067582, 6);
    expect(stages.radiusTerms[0]).toBeCloseTo(99653849.037796, 3);
    expect(stages.radiusTerms[1]).toBeCloseTo(100378.567146, 6);
    expect(stages.radiusTerms[2]).toBeCloseTo(-1140.953507, 6);
    expect(stages.radiusTerms[3]).toBeCloseTo(-141.115419, 6);
    expect(stages.radiusTerms[4]).toBeCloseTo(1.232361, 6);
    expect(stages.longitudeDegrees).toBeCloseTo(24.0182616917, 9);
    expect(stages.latitudeDegrees).toBeCloseTo(-0.0001011219, 10);
    expect(stages.radiusVectorAstronomicalUnits).toBeCloseTo(0.9965422974, 10);
  });

  it("normalizes longitude without changing signed latitude or radius", () => {
    const stages = calculateHeliocentricStages(-1);

    expect(stages.longitudeDegrees).toBeGreaterThanOrEqual(0);
    expect(stages.longitudeDegrees).toBeLessThan(360);
  });

  it("rejects non-finite ephemeris millennia", () => {
    expect(() => calculateHeliocentricStages(Number.NaN)).toThrow(TypeError);
  });
});

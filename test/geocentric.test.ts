import { describe, expect, it } from "vitest";

import { calculateGeocentricAndApparentStages, nutationCoefficients } from "../src/geocentric.js";
import { calculateHeliocentricStages } from "../src/heliocentric.js";
import { calculateJulianTime } from "../src/time.js";

describe("nutation coefficients", () => {
  it("preserves all reviewed rows and representative entries", () => {
    expect(nutationCoefficients).toHaveLength(63);
    expect(nutationCoefficients[0]).toEqual([0, 0, 0, 0, 1, -171996, -174.2, 92025, 8.9]);
    expect(nutationCoefficients[31]).toEqual([-2, 0, 1, 0, 1, -13, 0, 7, 0]);
    expect(nutationCoefficients[62]).toEqual([2, -1, 0, 2, 2, -3, 0, 0, 0]);
  });
});

describe("geocentric and apparent stages", () => {
  it("matches the published worked-example checkpoints", () => {
    const julianTime = calculateJulianTime(Date.UTC(2003, 9, 17, 19, 30, 30), {
      deltaTSeconds: 67,
      ut1MinusUtcSeconds: 0,
    });
    const heliocentric = calculateHeliocentricStages(julianTime.julianEphemerisMillennium);
    const stages = calculateGeocentricAndApparentStages({ heliocentric, julianTime });

    expect(stages.geocentricLongitudeDegrees).toBeCloseTo(204.0182616917, 9);
    expect(stages.geocentricLatitudeDegrees).toBeCloseTo(0.0001011219, 10);
    expect(stages.nutationInLongitudeDegrees).toBeCloseTo(-0.0039984, 7);
    expect(stages.nutationInObliquityDegrees).toBeCloseTo(0.00166657, 7);
    expect(stages.trueObliquityDegrees).toBeCloseTo(23.440465, 5);
    expect(stages.apparentLongitudeDegrees).toBeCloseTo(204.0085519281, 8);
    expect(stages.rightAscensionDegrees).toBeCloseTo(202.22741, 5);
    expect(stages.declinationDegrees).toBeCloseTo(-9.31434, 5);
    expect(stages.apparentSiderealTimeDegrees).toBeCloseTo(318.51191, 5);
  });

  it("normalizes longitudes and preserves the geocentric latitude sign inversion", () => {
    const stages = calculateGeocentricAndApparentStages({
      heliocentric: {
        longitudeDegrees: 180,
        latitudeDegrees: 12,
        radiusVectorAstronomicalUnits: 1,
      },
      julianTime: {
        julianDay: 2451545,
        julianCentury: 0,
        julianEphemerisCentury: 0,
        julianEphemerisMillennium: 0,
      },
    });

    expect(stages.geocentricLongitudeDegrees).toBe(0);
    expect(stages.geocentricLatitudeDegrees).toBe(-12);
    expect(stages.rightAscensionDegrees).toBeGreaterThanOrEqual(0);
    expect(stages.rightAscensionDegrees).toBeLessThan(360);
    expect(stages.meanSiderealTimeDegrees).toBeGreaterThanOrEqual(0);
    expect(stages.meanSiderealTimeDegrees).toBeLessThan(360);
  });

  it("uses the approved negative fourth-order mean-obliquity coefficient", () => {
    const stages = calculateGeocentricAndApparentStages({
      heliocentric: {
        longitudeDegrees: 0,
        latitudeDegrees: 0,
        radiusVectorAstronomicalUnits: 1,
      },
      julianTime: {
        julianDay: 2451545,
        julianCentury: 0,
        julianEphemerisCentury: 0,
        julianEphemerisMillennium: 10,
      },
    });

    expect(stages.meanObliquityDegrees).toBeCloseTo(22.6114856, 7);
  });

  it("rejects non-finite stage inputs", () => {
    expect(() =>
      calculateGeocentricAndApparentStages({
        heliocentric: {
          longitudeDegrees: Number.NaN,
          latitudeDegrees: 0,
          radiusVectorAstronomicalUnits: 1,
        },
        julianTime: {
          julianDay: 2451545,
          julianCentury: 0,
          julianEphemerisCentury: 0,
          julianEphemerisMillennium: 0,
        },
      }),
    ).toThrow(TypeError);
  });
});

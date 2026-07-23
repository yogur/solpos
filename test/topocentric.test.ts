import { describe, expect, it } from "vitest";

import { calculateGeocentricAndApparentStages } from "../src/geocentric.js";
import { calculateHeliocentricStages } from "../src/heliocentric.js";
import { calculateJulianTime } from "../src/time.js";
import { calculateTopocentricStages } from "../src/topocentric.js";

describe("topocentric stages", () => {
  it("matches the published parallax and coordinate checkpoints", () => {
    const julianTime = calculateJulianTime(Date.UTC(2003, 9, 17, 19, 30, 30), {
      deltaTSeconds: 67,
      ut1MinusUtcSeconds: 0,
    });
    const heliocentric = calculateHeliocentricStages(julianTime.julianEphemerisMillennium);
    const geocentric = calculateGeocentricAndApparentStages({ heliocentric, julianTime });
    const stages = calculateTopocentricStages({
      latitudeDegrees: 39.742476,
      longitudeDegrees: -105.1786,
      elevationMeters: 1830.14,
      apparentSiderealTimeDegrees: geocentric.apparentSiderealTimeDegrees,
      rightAscensionDegrees: geocentric.rightAscensionDegrees,
      declinationDegrees: geocentric.declinationDegrees,
      radiusVectorAstronomicalUnits: heliocentric.radiusVectorAstronomicalUnits,
    });

    expect(stages.hourAngleDegrees).toBeCloseTo(11.1059, 5);
    expect(stages.topocentricHourAngleDegrees).toBeCloseTo(11.10629, 4);
    expect(stages.rightAscensionDegrees).toBeCloseTo(202.22704, 5);
    expect(stages.declinationDegrees).toBeCloseTo(-9.316179, 5);
    expect(stages.azimuthDegrees).toBeCloseTo(194.34024, 5);
  });

  it("normalizes the north-referenced azimuth", () => {
    const stages = calculateTopocentricStages({
      latitudeDegrees: 0,
      longitudeDegrees: 0,
      elevationMeters: 0,
      apparentSiderealTimeDegrees: 0,
      rightAscensionDegrees: 0,
      declinationDegrees: 0,
      radiusVectorAstronomicalUnits: 1,
    });

    expect(stages.azimuthDegrees).toBeGreaterThanOrEqual(0);
    expect(stages.azimuthDegrees).toBeLessThan(360);
  });

  it("rejects non-finite inputs", () => {
    expect(() =>
      calculateTopocentricStages({
        latitudeDegrees: Number.NaN,
        longitudeDegrees: 0,
        elevationMeters: 0,
        apparentSiderealTimeDegrees: 0,
        rightAscensionDegrees: 0,
        declinationDegrees: 0,
        radiusVectorAstronomicalUnits: 1,
      }),
    ).toThrow(TypeError);
  });
});

import { describe, expect, it } from "vitest";

import { calculateJulianTime } from "../src/time.js";

const noOffsets = {
  deltaTSeconds: 0,
  ut1MinusUtcSeconds: 0,
};

function epochMilliseconds(year: number, month: number, day: number): number {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getTime();
}

describe("Julian time", () => {
  it("matches published Julian-day checkpoints", () => {
    const j2000 = calculateJulianTime(Date.UTC(2000, 0, 1, 12), noOffsets);
    const startOf1999 = calculateJulianTime(Date.UTC(1999, 0, 1), noOffsets);
    const publishedExample = calculateJulianTime(Date.UTC(2003, 9, 17, 19, 30, 30), noOffsets);

    expect(j2000.julianDay).toBe(2_451_545);
    expect(j2000.julianCentury).toBe(0);
    expect(j2000.julianEphemerisCentury).toBe(0);
    expect(j2000.julianEphemerisMillennium).toBe(0);
    expect(startOf1999.julianDay).toBe(2_451_179.5);
    expect(startOf1999.julianCentury).toBeCloseTo(-0.0100068446269678, 14);
    expect(publishedExample.julianDay).toBeCloseTo(2_452_930.312847222, 9);
  });

  it("uses the proleptic Gregorian calendar through the 1582 reform dates", () => {
    const octoberFourth = calculateJulianTime(Date.UTC(1582, 9, 4), noOffsets);
    const octoberFifth = calculateJulianTime(Date.UTC(1582, 9, 5), noOffsets);

    expect(octoberFifth.julianDay - octoberFourth.julianDay).toBe(1);
  });

  it.each([
    [-2000, 1, 1, 990_574.5],
    [0, 1, 1, 1_721_059.5],
    [6000, 12, 31, 3_912_879.5],
  ])(
    "matches the supported proleptic-Gregorian boundary %i-%i-%i",
    (year, month, day, expected) => {
      expect(calculateJulianTime(epochMilliseconds(year, month, day), noOffsets).julianDay).toBe(
        expected,
      );
    },
  );

  it.each([
    [-1900, 2, 28, -1900, 3, 1],
    [-1899, 2, 28, -1899, 3, 1],
  ])(
    "keeps consecutive BCE dates one day apart across %i-%i-%i",
    (firstYear, firstMonth, firstDay, secondYear, secondMonth, secondDay) => {
      const first = calculateJulianTime(
        epochMilliseconds(firstYear, firstMonth, firstDay),
        noOffsets,
      );
      const second = calculateJulianTime(
        epochMilliseconds(secondYear, secondMonth, secondDay),
        noOffsets,
      );

      expect(second.julianDay - first.julianDay).toBe(1);
    },
  );

  it("derives UT1 and TT from their respective supplied offsets", () => {
    const time = calculateJulianTime(Date.UTC(2000, 0, 1), {
      deltaTSeconds: 64,
      ut1MinusUtcSeconds: 0.5,
    });

    expect(time.utcJulianDay).toBe(2_451_544.5);
    expect(time.julianDay).toBeCloseTo(2_451_544.5000057872, 10);
    expect(time.julianEphemerisDay).toBeCloseTo(2_451_544.500746528, 9);
    expect(time.julianCentury).toBeCloseTo(-0.0000136890954897, 15);
    expect(time.julianEphemerisCentury).toBeCloseTo(-0.0000136688151088, 15);
    expect(time.julianEphemerisMillennium).toBeCloseTo(-0.0000013668815109, 16);
  });

  it("rejects invalid instants and time-scale inputs", () => {
    expect(() => calculateJulianTime(Number.NaN, noOffsets)).toThrow(TypeError);
    expect(() => calculateJulianTime(0.5, noOffsets)).toThrow(RangeError);
    expect(() =>
      calculateJulianTime(0, { deltaTSeconds: Number.NaN, ut1MinusUtcSeconds: 0 }),
    ).toThrow(TypeError);
    expect(() =>
      calculateJulianTime(0, { deltaTSeconds: 0, ut1MinusUtcSeconds: Number.NEGATIVE_INFINITY }),
    ).toThrow(TypeError);
  });
});

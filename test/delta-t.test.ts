import { describe, expect, it } from "vitest";

import { estimateDeltaTSeconds } from "../src/index.js";

describe("Delta-T estimation", () => {
  it.each([
    [-1_999, 46_650.216806],
    [-500, 17_202.902711],
    [0, 10_583.177335],
    [500, 5_709.631473],
    [1_600, 119.959107],
    [1_700, 8.836669],
    [1_800, 13.70616],
    [1_860, 7.643468],
    [1_900, -2.727849],
    [1_920, 21.235073],
    [1_941, 24.797268],
    [1_961, 33.594799],
    [1_986, 54.896276],
    [2_005, 64.686337],
    [2_050, 93.084789],
    [2_150, 328.568006],
    [3_000, 4_435.994672],
  ])("matches the selected polynomial at the %i branch boundary", (year, expected) => {
    expect(estimateDeltaTSeconds({ date: { year, month: 1, day: 1 } })).toBeCloseTo(expected, 6);
  });

  it("uses the selected month midpoint", () => {
    const januaryFirst = estimateDeltaTSeconds({ date: { year: 2_010, month: 1, day: 1 } });
    const januaryLast = estimateDeltaTSeconds({ date: { year: 2_010, month: 1, day: 31 } });

    expect(januaryFirst).toBeCloseTo(66.718691, 6);
    expect(januaryLast).toBe(januaryFirst);
    expect(estimateDeltaTSeconds({ date: { year: 2_010, month: 7, day: 31 } })).toBeCloseTo(
      66.937296,
      6,
    );
    expect(estimateDeltaTSeconds({ date: { year: -1_999, month: 12, day: 1 } })).toBeCloseTo(
      46_627.814939,
      6,
    );
    expect(estimateDeltaTSeconds({ date: { year: 3_000, month: 12, day: 1 } })).toBeCloseTo(
      4_442.920272,
      6,
    );
  });

  it("rejects unsupported or invalid civil dates", () => {
    expect(() => estimateDeltaTSeconds({ date: { year: -2_000, month: 1, day: 1 } })).toThrow(
      RangeError,
    );
    expect(() => estimateDeltaTSeconds({ date: { year: 3_001, month: 1, day: 1 } })).toThrow(
      RangeError,
    );
    expect(() => estimateDeltaTSeconds({ date: { year: 1_900, month: 2, day: 29 } })).toThrow(
      RangeError,
    );
    expect(() => estimateDeltaTSeconds({ date: { year: 2_000, month: 2, day: 29 } })).not.toThrow();
    expect(() => estimateDeltaTSeconds({ date: { year: Number.NaN, month: 1, day: 1 } })).toThrow(
      TypeError,
    );
  });
});

import { describe, expect, it } from "vitest";

import {
  degreesToRadians,
  evaluatePolynomial,
  normalize,
  normalizeDayFraction,
  normalizeDegrees,
  normalizeHalfTurnDegrees,
  radiansToDegrees,
  truncateTowardZero,
} from "../src/math.js";

describe("normalization", () => {
  it("wraps positive and negative values into a half-open interval", () => {
    expect(normalizeDegrees(0)).toBe(0);
    expect(normalizeDegrees(360)).toBe(0);
    expect(normalizeDegrees(-360)).toBe(0);
    expect(normalizeDegrees(-0.5)).toBe(359.5);
    expect(normalizeDegrees(721.25)).toBe(1.25);
    expect(normalizeHalfTurnDegrees(-1)).toBe(179);
    expect(normalizeDayFraction(-0.25)).toBe(0.75);
  });

  it("does not return negative zero at a wrap boundary", () => {
    expect(Object.is(normalizeDegrees(-360), -0)).toBe(false);
  });

  it("rejects invalid values and periods", () => {
    expect(() => normalize(Number.NaN, 360)).toThrow(TypeError);
    expect(() => normalize(1, Number.POSITIVE_INFINITY)).toThrow(TypeError);
    expect(() => normalize(1, 0)).toThrow(RangeError);
    expect(() => normalize(1, -1)).toThrow(RangeError);
  });
});

describe("truncation", () => {
  it("truncates toward zero", () => {
    expect(truncateTowardZero(8.7)).toBe(8);
    expect(truncateTowardZero(-8.7)).toBe(-8);
  });

  it("rejects non-finite values", () => {
    expect(() => truncateTowardZero(Number.NEGATIVE_INFINITY)).toThrow(TypeError);
  });
});

describe("angle conversion", () => {
  it("converts between degrees and radians", () => {
    expect(degreesToRadians(180)).toBeCloseTo(Math.PI, 15);
    expect(radiansToDegrees(Math.PI / 2)).toBeCloseTo(90, 15);
  });

  it("rejects non-finite angles", () => {
    expect(() => degreesToRadians(Number.NaN)).toThrow(TypeError);
    expect(() => radiansToDegrees(Number.POSITIVE_INFINITY)).toThrow(TypeError);
  });
});

describe("polynomial evaluation", () => {
  it("uses coefficients in descending order", () => {
    expect(evaluatePolynomial([2, -3, 1], 4)).toBe(21);
    expect(evaluatePolynomial([5], 12)).toBe(5);
  });

  it("rejects invalid inputs", () => {
    expect(() => evaluatePolynomial([], 1)).toThrow(RangeError);
    expect(() => evaluatePolynomial([1, Number.NaN], 1)).toThrow(TypeError);
    expect(() => evaluatePolynomial([1], Number.POSITIVE_INFINITY)).toThrow(TypeError);
  });
});

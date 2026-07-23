import { evaluatePolynomial } from "./math.js";

const ESTIMATOR_MINIMUM_YEAR = -1_999;
const ESTIMATOR_MAXIMUM_YEAR = 3_000;

export interface CivilDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface EstimateDeltaTInput {
  readonly date: CivilDate;
}

function requireFiniteNumber(value: unknown, name: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }
}

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }

  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function validateCivilDate(value: unknown): CivilDate {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("date must be an object");
  }

  const { year, month, day } = value as Record<string, unknown>;
  requireFiniteNumber(year, "date.year");
  requireFiniteNumber(month, "date.month");
  requireFiniteNumber(day, "date.day");

  if (!Number.isInteger(year)) {
    throw new RangeError("date.year must be an integer");
  }

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError("date.month must be an integer from 1 through 12");
  }

  if (!Number.isInteger(day) || day < 1 || day > daysInMonth(year, month)) {
    throw new RangeError("date.day must be valid for the selected month and year");
  }

  return { year, month, day };
}

function estimateForDecimalYear(decimalYear: number): number {
  if (decimalYear < -500) {
    const u = (decimalYear - 1_820) / 100;
    return -20 + 32 * u ** 2;
  }

  if (decimalYear < 500) {
    return evaluatePolynomial(
      [0.0090316521, 0.022174192, -0.1798452, -5.952053, 33.78311, -1_014.41, 10_583.6],
      decimalYear / 100,
    );
  }

  if (decimalYear < 1_600) {
    return evaluatePolynomial(
      [0.0083572073, -0.005050998, -0.8503463, 0.319781, 71.23472, -556.01, 1_574.2],
      (decimalYear - 1_000) / 100,
    );
  }

  if (decimalYear < 1_700) {
    return evaluatePolynomial([1 / 7_129, -0.01532, -0.9808, 120], decimalYear - 1_600);
  }

  if (decimalYear < 1_800) {
    return evaluatePolynomial(
      [-1 / 1_174_000, 0.00013336, -0.0059285, 0.1603, 8.83],
      decimalYear - 1_700,
    );
  }

  if (decimalYear < 1_860) {
    return evaluatePolynomial(
      [
        0.000000000875, -0.0000001699, 0.0000121272, -0.00037436, 0.0041116, 0.0068612, -0.332447,
        13.72,
      ],
      decimalYear - 1_800,
    );
  }

  if (decimalYear < 1_900) {
    return evaluatePolynomial(
      [1 / 233_174, -0.0004473624, 0.01680668, -0.251754, 0.5737, 7.62],
      decimalYear - 1_860,
    );
  }

  if (decimalYear < 1_920) {
    return evaluatePolynomial(
      [-0.000197, 0.0061966, -0.0598939, 1.494119, -2.79],
      decimalYear - 1_900,
    );
  }

  if (decimalYear < 1_941) {
    return evaluatePolynomial([0.0020936, -0.0761, 0.84493, 21.2], decimalYear - 1_920);
  }

  if (decimalYear < 1_961) {
    return evaluatePolynomial([1 / 2_547, -1 / 233, 0.407, 29.07], decimalYear - 1_950);
  }

  if (decimalYear < 1_986) {
    return evaluatePolynomial([-1 / 718, -1 / 260, 1.067, 45.45], decimalYear - 1_975);
  }

  if (decimalYear < 2_005) {
    return evaluatePolynomial(
      [0.00002373599, 0.000651814, 0.0017275, -0.060374, 0.3345, 63.86],
      decimalYear - 2_000,
    );
  }

  if (decimalYear < 2_050) {
    return evaluatePolynomial([0.005589, 0.32217, 62.92], decimalYear - 2_000);
  }

  if (decimalYear < 2_150) {
    const u = (decimalYear - 1_820) / 100;
    return -20 + 32 * u ** 2 - 0.5628 * (2_150 - decimalYear);
  }

  const u = (decimalYear - 1_820) / 100;
  return -20 + 32 * u ** 2;
}

export function estimateDeltaTSeconds(input: EstimateDeltaTInput): number {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new TypeError("input must be an object");
  }

  const date = validateCivilDate(input.date);

  if (date.year < ESTIMATOR_MINIMUM_YEAR || date.year > ESTIMATOR_MAXIMUM_YEAR) {
    throw new RangeError("date.year is outside the supported Delta-T estimator range");
  }

  const decimalYear = date.year + (date.month - 0.5) / 12;
  return estimateForDecimalYear(decimalYear);
}

function requireFiniteNumber(value: unknown, name: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }
}

export function normalize(value: number, period: number): number {
  requireFiniteNumber(value, "value");
  requireFiniteNumber(period, "period");

  if (period <= 0) {
    throw new RangeError("period must be greater than zero");
  }

  const normalized = value - period * Math.floor(value / period);
  return normalized === 0 ? 0 : normalized;
}

export function normalizeDegrees(value: number): number {
  return normalize(value, 360);
}

export function normalizeHalfTurnDegrees(value: number): number {
  return normalize(value, 180);
}

export function normalizeDayFraction(value: number): number {
  return normalize(value, 1);
}

export function degreesToRadians(value: number): number {
  requireFiniteNumber(value, "value");
  return (value * Math.PI) / 180;
}

export function radiansToDegrees(value: number): number {
  requireFiniteNumber(value, "value");
  return (value * 180) / Math.PI;
}

export function truncateTowardZero(value: number): number {
  requireFiniteNumber(value, "value");
  return Math.trunc(value);
}

export function evaluatePolynomial(coefficients: readonly number[], value: number): number {
  if (!Array.isArray(coefficients)) {
    throw new TypeError("coefficients must be an array");
  }

  if (coefficients.length === 0) {
    throw new RangeError("coefficients must not be empty");
  }

  requireFiniteNumber(value, "value");

  let result = 0;

  for (const [index, coefficient] of coefficients.entries()) {
    requireFiniteNumber(coefficient, `coefficients[${index}]`);
    result = result * value + coefficient;
  }

  return result;
}

const SECONDS_PER_DAY = 86_400;
const DAYS_PER_JULIAN_CENTURY = 36_525;
const JULIAN_EPOCH = 2_451_545;
const UNIX_EPOCH_JULIAN_DAY = 2_440_587.5;

export interface TimeScaleOffsets {
  readonly deltaTSeconds: number;
  readonly ut1MinusUtcSeconds: number;
}

export interface JulianTime {
  readonly utcJulianDay: number;
  readonly julianDay: number;
  readonly julianEphemerisDay: number;
  readonly julianCentury: number;
  readonly julianEphemerisCentury: number;
  readonly julianEphemerisMillennium: number;
}

function requireFiniteNumber(value: unknown, name: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }
}

function validateEpochMilliseconds(epochMilliseconds: number): void {
  requireFiniteNumber(epochMilliseconds, "epochMilliseconds");

  if (!Number.isSafeInteger(epochMilliseconds)) {
    throw new RangeError("epochMilliseconds must be a safe integer");
  }

  const date = new Date(epochMilliseconds);

  if (Number.isNaN(date.getTime())) {
    throw new RangeError("epochMilliseconds must be a valid ECMAScript instant");
  }
}

function utcJulianDay(epochMilliseconds: number): number {
  return epochMilliseconds / (SECONDS_PER_DAY * 1_000) + UNIX_EPOCH_JULIAN_DAY;
}

export function calculateJulianTime(
  epochMilliseconds: number,
  offsets: TimeScaleOffsets,
): JulianTime {
  validateEpochMilliseconds(epochMilliseconds);
  requireFiniteNumber(offsets.deltaTSeconds, "deltaTSeconds");
  requireFiniteNumber(offsets.ut1MinusUtcSeconds, "ut1MinusUtcSeconds");

  const utcDay = utcJulianDay(epochMilliseconds);
  const julianDay = utcDay + offsets.ut1MinusUtcSeconds / SECONDS_PER_DAY;
  const julianEphemerisDay = julianDay + offsets.deltaTSeconds / SECONDS_PER_DAY;
  const julianCentury = (julianDay - JULIAN_EPOCH) / DAYS_PER_JULIAN_CENTURY;
  const julianEphemerisCentury = (julianEphemerisDay - JULIAN_EPOCH) / DAYS_PER_JULIAN_CENTURY;

  return {
    utcJulianDay: utcDay,
    julianDay,
    julianEphemerisDay,
    julianCentury,
    julianEphemerisCentury,
    julianEphemerisMillennium: julianEphemerisCentury / 10,
  };
}

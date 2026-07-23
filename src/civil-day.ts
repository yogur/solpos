import { Temporal } from "temporal-polyfill";

import type { CivilDate } from "./delta-t.js";

const MINIMUM_YEAR = -2_000;
const MAXIMUM_YEAR = 6_000;

interface CivilDayBounds {
  readonly startEpochMilliseconds: number;
  readonly endEpochMilliseconds: number;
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

function validateCivilDate(value: CivilDate): CivilDate {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("date must be an object");
  }

  const { year, month, day } = value as unknown as Record<string, unknown>;
  requireFiniteNumber(year, "date.year");
  requireFiniteNumber(month, "date.month");
  requireFiniteNumber(day, "date.day");

  if (!Number.isInteger(year) || year < MINIMUM_YEAR || year > MAXIMUM_YEAR) {
    throw new RangeError("date.year must be an integer from -2000 through 6000");
  }

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError("date.month must be an integer from 1 through 12");
  }

  if (!Number.isInteger(day) || day < 1 || day > daysInMonth(year, month)) {
    throw new RangeError("date.day must be valid for the selected month and year");
  }

  return { year, month, day };
}

function resolveStartOfDay(date: Temporal.PlainDate, timeZone: string): Temporal.ZonedDateTime {
  return date.toZonedDateTime(timeZone).startOfDay();
}

function hasRequestedDate(zonedDateTime: Temporal.ZonedDateTime, date: CivilDate): boolean {
  return (
    zonedDateTime.year === date.year &&
    zonedDateTime.month === date.month &&
    zonedDateTime.day === date.day
  );
}

export function resolveCivilDayBounds(dateInput: CivilDate, timeZone: string): CivilDayBounds {
  const date = validateCivilDate(dateInput);

  if (typeof timeZone !== "string") {
    throw new TypeError("timeZone must be a string");
  }

  if (timeZone.length === 0) {
    throw new RangeError("timeZone must be a non-empty supported identifier");
  }

  try {
    const plainDate = new Temporal.PlainDate(date.year, date.month, date.day);
    const start = resolveStartOfDay(plainDate, timeZone);

    if (!hasRequestedDate(start, date)) {
      throw new RangeError("date does not exist in the selected time zone");
    }

    const end = resolveStartOfDay(plainDate.add({ days: 1 }), timeZone);

    return {
      startEpochMilliseconds: start.epochMilliseconds,
      endEpochMilliseconds: end.epochMilliseconds,
    };
  } catch (error) {
    if (error instanceof RangeError) {
      throw error;
    }

    throw new RangeError("timeZone must be a supported identifier", { cause: error });
  }
}

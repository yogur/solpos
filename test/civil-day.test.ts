import { describe, expect, it } from "vitest";

import { resolveCivilDayBounds } from "../src/civil-day.js";

describe("civil-day resolution", () => {
  it("resolves fixed-offset boundaries", () => {
    expect(resolveCivilDayBounds({ year: 2026, month: 7, day: 17 }, "+03:00")).toEqual({
      startEpochMilliseconds: 1_784_235_600_000,
      endEpochMilliseconds: 1_784_322_000_000,
    });
  });

  it.each([
    [2026, 3, 8, 1_772_946_000_000, 1_773_028_800_000],
    [2026, 11, 1, 1_793_505_600_000, 1_793_595_600_000],
  ])(
    "keeps the actual New York boundaries on %i-%i-%i",
    (year, month, day, startEpochMilliseconds, endEpochMilliseconds) => {
      expect(resolveCivilDayBounds({ year, month, day }, "America/New_York")).toEqual({
        startEpochMilliseconds,
        endEpochMilliseconds,
      });
    },
  );

  it("uses the first valid instant when an ordinary midnight is skipped", () => {
    expect(resolveCivilDayBounds({ year: 2018, month: 11, day: 4 }, "America/Sao_Paulo")).toEqual({
      startEpochMilliseconds: 1_541_300_400_000,
      endEpochMilliseconds: 1_541_383_200_000,
    });
  });

  it("rejects wholly skipped civil dates and invalid identifiers", () => {
    expect(() => resolveCivilDayBounds({ year: 2011, month: 12, day: 30 }, "Pacific/Apia")).toThrow(
      RangeError,
    );
    expect(() => resolveCivilDayBounds({ year: 2026, month: 7, day: 17 }, "not/a-zone")).toThrow(
      RangeError,
    );
  });

  it("rejects invalid civil dates with the approved error categories", () => {
    expect(() => resolveCivilDayBounds({ year: 2026, month: 2, day: 29 }, "UTC")).toThrow(
      RangeError,
    );
    expect(() => resolveCivilDayBounds({ year: 6_001, month: 1, day: 1 }, "UTC")).toThrow(
      RangeError,
    );
    expect(() => resolveCivilDayBounds({ year: Number.NaN, month: 1, day: 1 }, "UTC")).toThrow(
      TypeError,
    );
    expect(() => resolveCivilDayBounds({ year: 2026, month: 7, day: 17 }, "")).toThrow(RangeError);
  });
});

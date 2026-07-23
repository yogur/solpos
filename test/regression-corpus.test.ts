import { describe, expect, it } from "vitest";

import { calculateDailySolarEvents, calculateSolarPosition } from "../src/index.js";
import {
  divergenceCeiling,
  finalDivergenceCeilings,
  reportPhysicalAngularUncertaintyDegrees,
} from "./conformance-ceilings.js";
import type { ComparisonKind, DivergenceQuantity } from "./conformance-ceilings.js";
import {
  corpusSources,
  regressionEventCases,
  regressionPositionCases,
} from "./fixtures/regression-corpus.js";

interface MaximumDivergence {
  caseId: string;
  value: number;
}

const maximumDivergence = new Map<ComparisonKind, Map<DivergenceQuantity, MaximumDivergence>>();

function recordDivergence(
  comparisonKind: ComparisonKind,
  quantity: DivergenceQuantity,
  caseId: string,
  value: number,
): void {
  let maxima = maximumDivergence.get(comparisonKind);
  if (maxima === undefined) {
    maxima = new Map<DivergenceQuantity, MaximumDivergence>();
    maximumDivergence.set(comparisonKind, maxima);
  }
  const previous = maxima.get(quantity);
  if (previous === undefined || value > previous.value) {
    maxima.set(quantity, { caseId, value });
  }
}

function angularDistanceDegrees(actual: number, expected: number): number {
  const direct = Math.abs(actual - expected);
  return Math.min(direct, 360 - direct);
}

function expectAngularValue(
  comparisonKind: ComparisonKind,
  quantity: DivergenceQuantity,
  caseId: string,
  actual: number,
  expected: number,
): void {
  const divergence =
    quantity === "azimuthDegrees"
      ? angularDistanceDegrees(actual, expected)
      : Math.abs(actual - expected);
  recordDivergence(comparisonKind, quantity, caseId, divergence);
  expect
    .soft(divergence, `${caseId} ${quantity}`)
    .toBeLessThanOrEqual(divergenceCeiling(comparisonKind, quantity));
}

function expectEventTime(
  comparisonKind: ComparisonKind,
  quantity: DivergenceQuantity,
  caseId: string,
  actual: number,
  expected: number,
): void {
  const divergence = Math.abs(actual - expected);
  recordDivergence(comparisonKind, quantity, caseId, divergence);
  expect
    .soft(divergence, `${caseId} ${quantity}`)
    .toBeLessThanOrEqual(divergenceCeiling(comparisonKind, quantity));
}

describe("regression corpus", () => {
  it("retains complete provenance metadata", () => {
    expect(Object.keys(corpusSources)).toEqual(["spa-report", "jpl-horizons", "iers-c04"]);

    for (const testCase of [...regressionPositionCases, ...regressionEventCases]) {
      expect(testCase.provenance.sourceIds.length, testCase.id).toBeGreaterThan(0);
      for (const sourceId of testCase.provenance.sourceIds) {
        expect(corpusSources[sourceId], `${testCase.id} source ${sourceId}`).toBeDefined();
      }
      if (testCase.provenance.sourceIds.includes("jpl-horizons")) {
        expect(testCase.provenance.dataSha256, testCase.id).toMatch(/^[0-9a-f]{64}$/);
        expect(testCase.comparisonKind, testCase.id).toBe("independent-model");
      } else {
        expect(testCase.comparisonKind, testCase.id).toBe("procedure-conformance");
      }
    }
  });

  it("keeps procedure angular ceilings materially below physical uncertainty", () => {
    const procedureCeilings = Object.entries(finalDivergenceCeilings["procedure-conformance"])
      .filter(([quantity]) => quantity.endsWith("Degrees"))
      .map(([, ceiling]) => ceiling)
      .filter((ceiling): ceiling is number => ceiling !== null);

    expect(procedureCeilings).not.toHaveLength(0);
    expect(Math.max(...procedureCeilings)).toBeLessThanOrEqual(
      reportPhysicalAngularUncertaintyDegrees / 100,
    );
  });

  it("reports maximum observed divergence for every measured quantity", () => {
    for (const testCase of regressionPositionCases) {
      const actual = calculateSolarPosition(testCase.input);
      const { expected } = testCase;
      expectAngularValue(
        testCase.comparisonKind,
        "azimuthDegrees",
        testCase.id,
        actual.azimuthDegrees,
        expected.azimuthDegrees,
      );

      if (expected.elevationDegrees !== undefined) {
        expectAngularValue(
          testCase.comparisonKind,
          "elevationDegrees",
          testCase.id,
          actual.elevationDegrees,
          expected.elevationDegrees,
        );
      }
      if (expected.zenithDegrees !== undefined) {
        expectAngularValue(
          testCase.comparisonKind,
          "zenithDegrees",
          testCase.id,
          actual.zenithDegrees,
          expected.zenithDegrees,
        );
      }
      if (expected.apparentElevationDegrees !== undefined) {
        expect(actual.apparent, `${testCase.id} apparent result`).toBeDefined();
        expectAngularValue(
          testCase.comparisonKind,
          "apparentElevationDegrees",
          testCase.id,
          actual.apparent?.elevationDegrees ?? Number.NaN,
          expected.apparentElevationDegrees,
        );
      }
      if (expected.apparentZenithDegrees !== undefined) {
        expectAngularValue(
          testCase.comparisonKind,
          "apparentZenithDegrees",
          testCase.id,
          actual.apparent?.zenithDegrees ?? Number.NaN,
          expected.apparentZenithDegrees,
        );
      }
      if (expected.refractionCorrectionDegrees !== undefined) {
        expectAngularValue(
          testCase.comparisonKind,
          "refractionCorrectionDegrees",
          testCase.id,
          actual.apparent?.refractionCorrectionDegrees ?? Number.NaN,
          expected.refractionCorrectionDegrees,
        );
      }
    }

    for (const testCase of regressionEventCases) {
      let actual: ReturnType<typeof calculateDailySolarEvents>;
      try {
        actual = calculateDailySolarEvents(testCase.input);
      } catch (error) {
        throw new Error(`${testCase.id} could not be calculated`, { cause: error });
      }
      expectEventTime(
        testCase.comparisonKind,
        "transitMilliseconds",
        testCase.id,
        actual.transit.epochMilliseconds,
        testCase.expectedTransitEpochMilliseconds,
      );
      expect
        .soft(actual.horizons, `${testCase.id} horizon count`)
        .toHaveLength(testCase.expectedHorizons.length);

      for (const [index, expectedHorizon] of testCase.expectedHorizons.entries()) {
        const actualHorizon = actual.horizons[index];
        expect(actualHorizon, `${testCase.id} horizon ${index}`).toBeDefined();
        if (actualHorizon === undefined) {
          continue;
        }
        expect
          .soft(actualHorizon.elevationDegrees, `${testCase.id} horizon ${index}`)
          .toBe(expectedHorizon.elevationDegrees);
        expect
          .soft(actualHorizon.outcome.kind, `${testCase.id} horizon ${index} outcome`)
          .toBe(expectedHorizon.outcome.kind);

        if (
          actualHorizon.outcome.kind === "crossings" &&
          expectedHorizon.outcome.kind === "crossings"
        ) {
          expectEventTime(
            testCase.comparisonKind,
            "ascendingMilliseconds",
            testCase.id,
            actualHorizon.outcome.ascending.epochMilliseconds,
            expectedHorizon.outcome.ascendingEpochMilliseconds,
          );
          expectEventTime(
            testCase.comparisonKind,
            "descendingMilliseconds",
            testCase.id,
            actualHorizon.outcome.descending.epochMilliseconds,
            expectedHorizon.outcome.descendingEpochMilliseconds,
          );
        } else if (
          actualHorizon.outcome.kind === "ascending-only" &&
          expectedHorizon.outcome.kind === "ascending-only"
        ) {
          expectEventTime(
            testCase.comparisonKind,
            "ascendingMilliseconds",
            testCase.id,
            actualHorizon.outcome.ascending.epochMilliseconds,
            expectedHorizon.outcome.ascendingEpochMilliseconds,
          );
        } else if (
          actualHorizon.outcome.kind === "descending-only" &&
          expectedHorizon.outcome.kind === "descending-only"
        ) {
          expectEventTime(
            testCase.comparisonKind,
            "descendingMilliseconds",
            testCase.id,
            actualHorizon.outcome.descending.epochMilliseconds,
            expectedHorizon.outcome.descendingEpochMilliseconds,
          );
        }
      }
    }

    const measuredQuantities = new Set(
      [...maximumDivergence.values()].flatMap((maxima) => [...maxima.keys()]),
    );
    expect([...measuredQuantities].sort()).toEqual(
      [
        "apparentElevationDegrees",
        "apparentZenithDegrees",
        "ascendingMilliseconds",
        "azimuthDegrees",
        "descendingMilliseconds",
        "elevationDegrees",
        "refractionCorrectionDegrees",
        "transitMilliseconds",
        "zenithDegrees",
      ].sort(),
    );
    for (const maxima of maximumDivergence.values()) {
      expect([...maxima.values()].every(({ value }) => Number.isFinite(value))).toBe(true);
    }
  });
});

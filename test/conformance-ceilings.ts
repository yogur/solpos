export type ComparisonKind = "independent-model" | "procedure-conformance";

export type DivergenceQuantity =
  | "apparentElevationDegrees"
  | "apparentZenithDegrees"
  | "ascendingMilliseconds"
  | "azimuthDegrees"
  | "descendingMilliseconds"
  | "elevationDegrees"
  | "refractionCorrectionDegrees"
  | "transitMilliseconds"
  | "zenithDegrees";

type DivergenceCeilings = Readonly<Record<DivergenceQuantity, number | null>>;

export const reportPhysicalAngularUncertaintyDegrees = 0.0003;

export const finalDivergenceCeilings: Readonly<Record<ComparisonKind, DivergenceCeilings>> = {
  "procedure-conformance": {
    apparentElevationDegrees: 0.0000021,
    apparentZenithDegrees: 0.0000021,
    ascendingMilliseconds: 5,
    azimuthDegrees: 0.0000006,
    descendingMilliseconds: 15,
    elevationDegrees: null,
    refractionCorrectionDegrees: null,
    transitMilliseconds: 10,
    zenithDegrees: null,
  },
  "independent-model": {
    apparentElevationDegrees: 0.000043,
    apparentZenithDegrees: 0.000043,
    ascendingMilliseconds: 23_000,
    azimuthDegrees: 0.00039,
    descendingMilliseconds: 7_000,
    elevationDegrees: 0.000044,
    refractionCorrectionDegrees: 0.000000013,
    transitMilliseconds: 100,
    zenithDegrees: 0.000044,
  },
};

export function divergenceCeiling(
  comparisonKind: ComparisonKind,
  quantity: DivergenceQuantity,
): number {
  const ceiling = finalDivergenceCeilings[comparisonKind][quantity];
  if (ceiling === null) {
    throw new Error(`${comparisonKind} has no recorded ${quantity} ceiling`);
  }
  return ceiling;
}

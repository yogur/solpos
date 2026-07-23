# Regression corpus provenance

The committed corpus is a compact, offline snapshot. Package tests do not contact these sources and
do not read any file outside this repository.

## Sources

- The revised Reda-Andreas report supplies its published worked position, transit, and crossing
  checkpoints.
- NASA/JPL Horizons supplies independent airless apparent Sun-center azimuth and elevation from DE441.
  Position rows are copied directly. Transit and arbitrary-horizon crossing instants are linearly
  interpolated between bracketing 30-second rows using local apparent hour angle or elevation.
- IERS EOP 20u24 C04 supplies observed daily `UT1 - UTC`. For dates with leap-second history,
  `Delta-T` is derived as `TAI - UTC + 32.184 s - (UT1 - UTC)`.

Every source-derived case in `regression-corpus.ts` records the SHA-256 digest of the exact Horizons
data rows used. The IERS source entry records one digest over the selected rows in date order. Source
URLs, acquisition date, API version, ephemeris, query conventions, and derivations are recorded beside
the fixtures.

Expected values come from the published checkpoints and independently sourced data above, never from
the implementation under test.

## Maintenance

The current corpus is intentionally compact and remains a typed TypeScript fixture. If it grows enough
to become difficult to review or reuse, move the inert values into a JSON file and load them through a
small typed runtime validator. Do not replace validation with a type assertion alone; malformed or
incomplete external data must fail before the regression calculations run.

## Interpreting divergence

Published worked values exercise the same mathematical procedure. Horizons cases are an independent
ephemeris comparison and may also reflect differences in Earth-orientation, reference-frame, and
ephemeris models. The harness reports the maximum observed difference per quantity; these numerical
differences are separate from atmospheric, terrain, visible-horizon, or instrument uncertainty.

The final procedure-conformance and independent-model ceilings, measured maxima, and supported-engine
evidence are recorded in [`doc/conformance.md`](../../doc/conformance.md).

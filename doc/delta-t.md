# Delta-T Estimator

## Purpose

`estimateDeltaTSeconds({ date })` provides a deterministic convenience estimate of Delta-T
(`TT - UT1`) when a caller does not supply a value. Solar position and daily-event results report
whether Delta-T was estimated or supplied.

Observed or otherwise authoritative caller values always take priority. The estimator is not an
Earth-orientation data service and does not use the network.

## Model

The estimator uses the piecewise polynomials published by Fred Espenak for NASA's _Five Millennium
Canon of Solar Eclipses_, covering calendar years `-1999` through `3000`.

- Decimal year is `year + (month - 0.5) / 12`.
- The validated day does not change the monthly estimate.
- Decimal year is used in every branch, including the parabolic branches before `-500` and after
  `2150`.
- Branch boundaries are `-500`, `500`, `1600`, `1700`, `1800`, `1860`, `1900`, `1920`, `1941`,
  `1961`, `1986`, `2005`, `2050`, and `2150`.
- The separate lunar-ephemeris correction used by the eclipse canon is not applied.
- The package does not extrapolate beyond the documented estimator interval.

Sources:

- Fred Espenak, NASA Goddard Space Flight Center,
  [Polynomial Expressions for Delta T](https://eclipse.gsfc.nasa.gov/SEhelp/deltatpoly2004.html).
- Fred Espenak and Jean Meeus,
  [_Five Millennium Catalog of Solar Eclipses: -1999 to +3000_](https://ntrs.nasa.gov/api/citations/20080040150/downloads/20080040150.pdf),
  NASA/TP-2008-214170, Section 2.7.

## Limitations

Delta-T is reconstructed or predicted rather than known exactly for much of the estimator interval.
The polynomials are convenient long-term approximations, not substitutes for observed
Earth-orientation data in precision-sensitive work.

Pass `timeScales.deltaTSeconds` to `calculateSolarPosition` or `calculateDailySolarEvents` when an
observed or more suitable modeled value is available. Calculations outside the estimator's
`-1999` through `3000` interval require that explicit value.

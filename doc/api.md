# API Reference

`@yogur/solpos` exposes one ESM package-root entry point. Every function accepts one named input
object. All angles are degrees and all public properties are readonly.

## Imports

```ts
import {
  calculateDailySolarEvents,
  calculateSolarPosition,
  estimateDeltaTSeconds,
  SolarCalculationError,
} from "@yogur/solpos";
```

The package root also exports the TypeScript types documented below. Astronomical stages,
coefficients, Julian-time values, and the time-zone implementation remain private.

## Shared values

```ts
interface UtcInstant {
  readonly epochMilliseconds: number;
}

interface CivilDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

interface GeographicCoordinates {
  readonly latitudeDegrees: number;
  readonly longitudeDegrees: number;
}

interface TimeScaleOptions {
  readonly deltaTSeconds?: number;
  readonly ut1MinusUtcSeconds?: number;
}

interface AppliedTimeScales {
  readonly deltaTSeconds: number;
  readonly deltaTSource: "estimated" | "supplied";
  readonly ut1MinusUtcSeconds: number;
  readonly ut1MinusUtcSource: "default" | "supplied";
}
```

`epochMilliseconds` is an integer Unix epoch value and ignores leap seconds. Civil dates use the
proleptic Gregorian calendar and astronomical year numbering: year `0` is `1 BCE`.

Delta-T is `TT - UT1`. `UT1 - UTC` is the observed Earth-rotation offset from civil atomic time. When
omitted, Delta-T is estimated and `UT1 - UTC` is zero. Results expose the applied values and sources.

## `calculateSolarPosition`

```ts
interface PositionObserver extends GeographicCoordinates {
  readonly elevationMeters: number;
}

interface AtmosphericConditions {
  readonly pressureMillibars: number;
  readonly temperatureCelsius: number;
}

interface SolarPositionInput {
  readonly instant: UtcInstant;
  readonly observer: PositionObserver;
  readonly timeScales?: TimeScaleOptions;
  readonly atmosphere?: AtmosphericConditions;
}

interface ApparentSolarPosition {
  readonly elevationDegrees: number;
  readonly zenithDegrees: number;
  readonly refractionCorrectionDegrees: number;
}

interface SolarPosition {
  readonly azimuthDegrees: number;
  readonly elevationDegrees: number;
  readonly zenithDegrees: number;
  readonly apparent?: ApparentSolarPosition;
  readonly timeScales: AppliedTimeScales;
}

function calculateSolarPosition(input: SolarPositionInput): SolarPosition;
```

The result always contains:

- azimuth measured eastward from true north in `[0, 360)`;
- geometric topocentric elevation in `[-90, 90]`; and
- geometric topocentric zenith in `[0, 180]`.

When `atmosphere` is supplied, `apparent` contains the atmosphere-corrected elevation and zenith plus
the correction itself. Azimuth is unchanged. The correction is zero when geometric elevation is below
zero, but `apparent` remains present to show that correction was requested.

## `calculateDailySolarEvents`

```ts
type StandardSolarHorizon =
  "sunrise-sunset" | "civil-twilight" | "nautical-twilight" | "astronomical-twilight";

interface CustomSolarHorizon {
  readonly elevationDegrees: number;
}

type SolarHorizon = StandardSolarHorizon | CustomSolarHorizon;

interface DailySolarEventsInput {
  readonly date: CivilDate;
  readonly timeZone: string;
  readonly location: GeographicCoordinates;
  readonly timeScales?: TimeScaleOptions;
  readonly horizons: readonly SolarHorizon[];
}

type HorizonCrossingOutcome =
  | {
      readonly kind: "crossings";
      readonly ascending: UtcInstant;
      readonly descending: UtcInstant;
    }
  | {
      readonly kind: "ascending-only";
      readonly ascending: UtcInstant;
    }
  | {
      readonly kind: "descending-only";
      readonly descending: UtcInstant;
    }
  | { readonly kind: "never-above" }
  | { readonly kind: "never-below" };

interface DailyHorizonEvents {
  readonly horizon: SolarHorizon;
  readonly elevationDegrees: number;
  readonly outcome: HorizonCrossingOutcome;
}

interface DailySolarEvents {
  readonly transit: UtcInstant;
  readonly horizons: readonly DailyHorizonEvents[];
  readonly timeScales: AppliedTimeScales;
}

function calculateDailySolarEvents(input: DailySolarEventsInput): DailySolarEvents;
```

`timeZone` accepts an IANA identifier such as `"Asia/Beirut"` or a textual fixed offset such as
`"+03:00"`, `"-07:00"`, or `"UTC"`. The package resolves the actual start and end of the selected
local day, including daylight-saving and midnight offset transitions. A whole local date skipped by a
zone transition is rejected.

The standard geometric solar-center horizons are:

| Name                    | Elevation |
| ----------------------- | --------: |
| `sunrise-sunset`        | `-0.8333` |
| `civil-twilight`        |      `-6` |
| `nautical-twilight`     |     `-12` |
| `astronomical-twilight` |     `-18` |

Custom horizons receive no automatic terrain, observer-elevation, horizon-dip, solar-radius, or
atmospheric adjustment.

The output preserves input horizon order and cardinality. An empty array requests transit only and
duplicate horizons are permitted.

### Crossing outcomes

- `crossings` contains an ascending and descending crossing in the selected civil day.
- `ascending-only` or `descending-only` means the other directional crossing lies outside that day.
- `never-above` means the Sun does not go above the requested elevation.
- `never-below` means the Sun does not go below the requested elevation.

Exact tangent contact is classified as non-crossing. All returned event instants lie in the half-open
UTC interval of the selected local day.

## `estimateDeltaTSeconds`

```ts
interface EstimateDeltaTInput {
  readonly date: CivilDate;
}

function estimateDeltaTSeconds(input: EstimateDeltaTInput): number;
```

The estimator returns seconds for years `-1999` through `3000`. The month selects the monthly decimal
year; the validated day does not affect the value. See [Delta-T Estimator](delta-t.md).

## Input ranges

All ranges are inclusive unless shown with an open endpoint.

| Input                     | Range or requirement                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| `epochMilliseconds`       | Finite safe integer whose UTC year is `-2000` through `6000`                             |
| `CivilDate.year`          | Integer `-2000` through `6000`; estimator defaults narrow this to `-1999` through `3000` |
| `CivilDate.month`         | Integer `1` through `12`                                                                 |
| `CivilDate.day`           | Valid integer day for the proleptic-Gregorian month and year                             |
| `latitudeDegrees`         | Finite, strictly between `-90` and `90`                                                  |
| `longitudeDegrees`        | Finite from `-180` through `180`; both endpoints identify the same meridian              |
| `elevationMeters`         | Any finite number; the model assumes a terrestrial observer near the reference ellipsoid |
| `pressureMillibars`       | Finite and at least `0`                                                                  |
| `temperatureCelsius`      | Finite and greater than `-273`                                                           |
| `deltaTSeconds`           | Any finite number                                                                        |
| `ut1MinusUtcSeconds`      | Any finite number                                                                        |
| custom `elevationDegrees` | Finite, strictly between `-90` and `90`                                                  |
| `timeZone`                | Non-empty supported IANA or textual fixed-offset identifier                              |

Exact geographic poles are excluded because the selected daily-event equation is undefined there and
true-north azimuth needs a separate pole-specific contract.

## Errors

`TypeError` reports a wrong runtime shape or primitive type, including `NaN` and infinity where a
finite number is required.

`RangeError` reports finite values outside their contracts, including invalid civil dates or zones,
unsupported default Delta-T years, and unusual local days with zero or multiple transits or repeated
same-direction crossings that cannot fit the singular result.

```ts
class SolarCalculationError extends Error {
  readonly code: "NUMERICAL_FAILURE";
}
```

`SolarCalculationError` reports an unexpected finite-input numerical failure. Input errors are not
converted to horizon outcomes, and numerical failures do not return partial results.

## Determinism and time-zone data

Calculations do not read locale, the system's current time zone, current time, network state, or
mutable package configuration. Named-zone resolution depends on the IANA rules available to the
runtime, so future political time-zone changes can affect future named-zone dates. Fixed offsets avoid
that variability.

The package uses a private pinned `temporal-polyfill` dependency for civil-day resolution. Temporal
types are not exported.

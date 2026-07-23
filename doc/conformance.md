# Conformance and Accuracy

## Evidence

The test suite uses three complementary kinds of evidence:

- published checkpoints from Ibrahim Reda and Afshin Andreas,
  [_Solar Position Algorithm for Solar Radiation Applications (Revised)_](https://docs.nrel.gov/docs/fy08osti/34302.pdf),
  NREL/TP-560-34302;
- NASA/JPL Horizons DE441 observer ephemerides for independently modeled positions and event roots;
  and
- IERS EOP 20u24 C04 Earth-orientation values for observed `UT1 - UTC`.

The repository's compact regression corpus records source URLs, acquisition dates, query conventions,
exact source-row hashes, and derivations. Tests are fully offline and never contact those sources.

## Interpreting the numbers

The suite keeps two numerical claims separate:

- **Procedure conformance** measures agreement with the revised SPA report's published worked values.
- **Independent-model comparison** measures differences from JPL Horizons DE441 using observed IERS
  inputs. These differences also contain reference-frame, ephemeris, Earth-orientation, and
  source-sampling differences.

Neither category is a universal physical event-time accuracy claim.

## Procedure-conformance ceilings

Each measured quantity has one repository-wide ceiling. Individual fixtures cannot loosen it.

| Quantity            | Final ceiling   | Observed maximum     |
| ------------------- | --------------- | -------------------- |
| Azimuth             | `0.0000006 deg` | `0.000000510240 deg` |
| Apparent elevation  | `0.0000021 deg` | `0.000002024037 deg` |
| Apparent zenith     | `0.0000021 deg` | `0.000002024037 deg` |
| Transit             | `10 ms`         | `8 ms`               |
| Ascending crossing  | `5 ms`          | `2 ms`               |
| Descending crossing | `15 ms`         | `13 ms`              |

The published worked example does not provide independent geometric elevation, geometric zenith, or
refraction-only values, so the package makes no procedure-conformance claim for those quantities.

## Independent-model ceilings

| Quantity              | Final ceiling     | Observed maximum     |
| --------------------- | ----------------- | -------------------- |
| Azimuth               | `0.00039 deg`     | `0.000382727638 deg` |
| Geometric elevation   | `0.000044 deg`    | `0.000042951647 deg` |
| Geometric zenith      | `0.000044 deg`    | `0.000042951647 deg` |
| Apparent elevation    | `0.000043 deg`    | `0.000042939861 deg` |
| Apparent zenith       | `0.000043 deg`    | `0.000042939861 deg` |
| Refraction correction | `0.000000013 deg` | `0.000000011786 deg` |
| Transit               | `100 ms`          | `88 ms`              |
| Ascending crossing    | `23,000 ms`       | `22,206 ms`          |
| Descending crossing   | `7,000 ms`        | `6,031 ms`           |

The event comparisons use roots linearly interpolated from independently acquired 30-second Horizons
samples. Their ceilings include source-sampling and model differences.

## Physical uncertainty

The revised SPA report states approximately `+/-0.0003 deg` physical uncertainty for solar zenith and
azimuth over years `-2000` through `6000`. The largest public angular procedure-conformance ceiling is
more than 140 times smaller than that figure.

That angular statement does not establish a universal event-time uncertainty. Observed sunrise,
sunset, and twilight also depend on:

- atmospheric refraction;
- terrain and the visible horizon;
- observer elevation and the chosen horizon convention;
- solar-radius convention;
- Delta-T and Earth-orientation inputs; and
- time-zone rules used to select a civil day.

Returned integer milliseconds represent computational results more finely than those physical inputs
can generally support.

## Coverage

The final suite covers:

- mathematical primitives and normalization boundaries;
- Julian and ephemeris time;
- every Delta-T polynomial branch;
- heliocentric, geocentric, apparent, and topocentric stages;
- atmospheric refraction;
- ordinary, short, long, skipped-midnight, and skipped-date civil days;
- transit, every standard horizon, and custom horizons;
- paired, single-direction, tangent, polar-day, and polar-night outcomes; and
- both hemispheres, equatorial and high latitudes, elevation, leap-day, and time-zone boundaries.

## Runtime scope

The final measurement was made on Node.js `24.18.0`, V8 `13.6.233.17-node.50`, on Windows x64. CI
runs the complete build and test suite on Node.js 20.

Floating-point results are tolerance-based rather than required to be bit-identical across V8
versions. No measured compatibility claim is currently made for SpiderMonkey, JavaScriptCore, or
other engines. Another engine should pass the same stage, position, event, and regression suite before
support is claimed.

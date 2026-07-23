# `@yogur/solpos`

Strict TypeScript library for topocentric solar position, solar transit, and arbitrary-horizon
crossings. The package is ESM-only and supports Node.js 20 or later and browser-oriented runtimes.

## Project overview

- [README.md](README.md) is the consumer guide and [doc/api.md](doc/api.md) defines public behavior.
- [doc/mathematical-procedure.md](doc/mathematical-procedure.md) records the implemented equations,
  units, conventions, and interpretation decisions.
- [doc/conformance.md](doc/conformance.md) records numerical ceilings, measured divergence, coverage,
  and physical limits.
- [doc/delta-t.md](doc/delta-t.md) documents the estimator model and its limitations.
- Surface incidence, irradiance, formatted local times, terrain models, and scheduling policy are
  outside the package scope.

## Architecture

- `src/index.ts` is the only public entry point; package exports expose no internal subpaths.
- `src/position.ts` validates public position inputs and composes the private astronomical stages.
- `src/events.ts` calculates transit and horizon crossings, then selects instants inside a resolved
  local civil day.
- `src/civil-day.ts` contains the private `temporal-polyfill` boundary for IANA and fixed-offset zones.
- `src/math.ts` and `src/time.ts` contain shared numerical and time-scale primitives.
- Heliocentric, geocentric, and topocentric stages remain private modules with focused tests.

## Codebase patterns

- Keep calculations pure, deterministic, finite-safe, and independent of locale, network access,
  current time, and the host's current time zone.
- Use typed readonly shapes for known data and keep astronomical intermediate structures private.
- Public instants are integer epoch milliseconds; civil dates use the proleptic Gregorian calendar.
- Derive UT1 from UTC with the supplied offset, then derive TT with Delta-T.
- Normalize event fractions for interpolation while retaining directional crossings' whole-day
  offsets when constructing final UTC instants.
- Use explicit `.js` extensions in relative imports and `import type` for type-only dependencies.

## Development commands

- `npm run build` — clean and emit ESM JavaScript, declarations, and embedded-source maps.
- `npm run typecheck` — type-check source and tests without emitting.
- `npm test` / `npm run test:watch` / `npm run test:coverage` — run Vitest.
- `npm run lint` / `npm run lint:check` — ESLint with or without auto-fix.
- `npm run format` / `npm run format:check` — Prettier with or without writes.
- `npm run pack:check` — clean-build and verify package contents, exports, declarations, source maps,
  documentation links, and consumer-document privacy.
- `npm run check` — run formatting, lint, type checking, tests, build, and package verification.

## Testing patterns

- Tests live under `test/` and use explicit Vitest imports.
- Verify private mathematical stages and published checkpoints before relying on end-result tests.
- Keep regression expectations independent of the implementation under test and preserve their
  source provenance in `test/fixtures/`.
- Keep procedure-conformance ceilings centralized in `test/conformance-ceilings.ts`; individual
  fixtures must not loosen them.
- Report computational divergence separately from atmosphere, terrain, visible-horizon, and other
  physical uncertainty.
- Run `npm run check` before committing release, API, numerical, dependency, or packaging changes.

## Packaging

- `tsconfig.json` covers editor, type-check, lint, and test inputs; `tsconfig.build.json` is the only
  emitter.
- Release builds remove `dist/` first so deleted modules cannot survive into a package.
- The npm package contains only `dist/`, `doc/`, `README.md`, `LICENSE`, and package metadata.
- Keep `temporal-polyfill` pinned and private; do not expose Temporal types.
- Add or change a package-root export only with matching API documentation, tests, and package checks.

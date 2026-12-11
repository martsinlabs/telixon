# Telixon

Phone number processing library for JavaScript/TypeScript. Priorities: **performance**, **accuracy**, **stability**, **semantic clarity**.

## Repository

pnpm monorepo with four published packages under `packages/` (core, web-sdk, angular, web-components)
and the docs site under `apps/docs`. The layout and the layer stack are in
[ARCHITECTURE.md](ARCHITECTURE.md#repository-layout).

### Core package

- `@telixon/engine` (dependency): the typed accessor API plus data modules compiled from Google's libphonenumber metadata. `data/directory.js` holds the prefix automaton over calling codes and the region directory, `data/calling-codes/<n>.js` one packed calling code with its formats, `data/regions/<XX>.js` a region's calling code module under the region's code, `data/non-geographical.js` the nine non-geographical calling codes, and `data/all-calling-codes.js` every calling code. The library owns installing. The registry opens the directory on construction and `installRegions` adds calling code modules, each unpacked the first time a number under it is read
- `src/modules/`: feature modules (`number-resolver`, `input-controller`, `regions` with `installRegions`, `isRegionInstalled`, `whenRegionInstalled`, `calling-codes` with `isCallingCodeInstalled`, `whenCallingCodeInstalled`, …)
- `src/models/`: shared types
- `src/utils/`: pure, reusable utilities
- `src/registry/`: the process-wide registry of installed calling codes (one per process via `globalThis`); opens the directory, unpacks a calling code on first read, settles the `whenRegionInstalled` and `whenCallingCodeInstalled` waiters
- Entry points: `index.ts` (the API, one build for every runtime); `index.all.ts` (`@telixon/core/all`, `installAllRegions`, every calling code carried in the bundle); `index.all-lazy.ts` (`@telixon/core/all-lazy`, `loadAndInstallAllRegions`, every calling code as a lazy chunk); `index.non-geographical.ts` (`@telixon/core/non-geographical`, `installNonGeographicalCallingCodes`, the nine non-geographical calling codes, which no region owns and no region module carries); `@telixon/core/regions/<XX>` modules written into `dist/regions` by `scripts/generate-region-modules.ts`

Build: `tsup`, then `tsx scripts/generate-region-modules.ts` writes the region modules.

## Stack

- TypeScript strict, pnpm 10, tsup, ESLint + typescript-eslint, Prettier

## Engineering standards

The canonical engineering standards live in [CONTRIBUTING.md](CONTRIBUTING.md) ("Engineering standards"). Follow them exactly.

Non-negotiable hard rules: pure functions or closure factories by default. A class is allowed only for one of five documented patterns (polymorphic contract, I/O adapter, framework contract, cached interface implementation, state machine; see CONTRIBUTING.md). No `any`, no default exports, no input mutations, no silent failures. Module-level and per-instance memoization caches are permitted as internal optimizations when the cached function stays referentially transparent.

## Pre-commit verification

Before reporting a code change as complete, run the pre-commit sequence in
[CONTRIBUTING.md](CONTRIBUTING.md) "Submitting changes" (step 3). Skip only for pure documentation
changes or read-only sessions.

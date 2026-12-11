# Architecture

How Telixon is structured, why, and the invariants keeping it coherent as it grows. Read this before
a non-trivial change.

## How to read this

For the short version, read [Organizing principle](#organizing-principle),
[Layer stack](#layer-stack), and [Data flow](#data-flow). The rest adds detail, one short
self-contained section at a time.

## Goals

Telixon is a phone number toolkit verified against Google libphonenumber. Four priorities drive
every decision, in order:

1. **Performance.** The input path runs on every keystroke. Allocation and indirection in hot paths
   count as defects.
2. **Accuracy.** Behavior is verified against Google's libphonenumber, the reference implementation,
   at a pinned commit. Divergence is a bug.
3. **Stability.** The public API is a contract. Additions are deliberate and removals are breaking.
4. **Semantic clarity.** Names, types, and module boundaries make correct use obvious and incorrect
   use awkward.

## Organizing principle

Everything follows from one idea:

> One pure, deterministic engine unaware of where it runs, wrapped in thin, replaceable layers, each
> adding exactly one concern and depending only on the layers beneath it.

Dependencies point toward the core and no layer reaches around its neighbor. Hold this invariant and
the rest (headless UI, portability, testability, small bundles) follows.

## Repository layout

Telixon is a pnpm monorepo. Published libraries live in `packages/` and non-published apps in
`apps/`.

```
telixon/
  packages/
    core/          @telixon/core    all phone-number logic, over @telixon/engine
    web-sdk/       @telixon/web-sdk headless widgets for the phone input and the region picker, plus the flag sprite
    angular/       @telixon/angular phone field directive and region picker for Angular
    web-components/ @telixon/web-components custom elements around the page's own <input>, built on web-sdk
  apps/
    docs/          landing page and documentation site (telixon.dev), never published to npm
    sandbox/       internal dev workbench (Vite + TS), never published
  examples/        runnable examples, one per topic
  CONTRIBUTING.md  engineering standards and the contributor workflow
  CLAUDE.md        AI-assistant operating notes
  ARCHITECTURE.md  this document
```

## Layer stack

Each layer adds one concern and depends only on layers beneath it.

| Layer | Where                                           | Adds                                                                                      | Depends on |
| ----- | ----------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------- |
| 0     | `@telixon/engine` data modules                  | Compiled tables, one module per calling code, provenance-pinned                           | nothing    |
| 1     | `@telixon/engine` accessor                      | Typed access and walk/format primitives over the tables                                   | layer 0    |
| 2     | `core/src/registry`, `core/src/modules/regions` | Installing and unpacking calling codes into the process-wide registry                     | layer 1    |
| 3     | `core/src/modules`                              | Resolution (the automaton walk) and the query methods, pure reads                         | layer 2    |
| 4     | `@telixon/web-sdk`                              | Headless widgets turning DOM events into controller calls, the region picker, `subscribe` | core       |
| 5     | `@telixon/angular`                              | Angular providers, directives, and components over the web-sdk widgets                    | web-sdk    |
| 6     | `@telixon/web-components`                       | Custom elements around the page's own `<input>`                                           | web-sdk    |
| 7     | user code                                       | All markup, styles, popup positioning                                                     | a binding  |

The split keeps the engine free of DOM, reactivity, and framework weight, while letting a caller
enter at the level matching the need:

- `@telixon/angular` for an Angular application
- `@telixon/web-components` for custom elements around the page's own `<input>`
- `@telixon/web-sdk` for a caller bringing their own UI
- `@telixon/core` for code without a DOM

`web-sdk` renders no markup of its own. It writes state and attributes onto elements the caller
owns. The flag sprite ships as a stylesheet and two images, with the `flagTransform` and
`flagOffset` helpers under `@telixon/web-sdk/flags`.

## Data flow

Input is strictly one-directional. The DOM is the source of raw events and the engine the source of
truth for the resolved value. Everything downstream reacts.

```
DOM event
  -> web-sdk translates it to a core insert / delete / caret operation
  -> core resolves and returns InputState
  -> web-sdk applies value and selection to the <input>, then notifies subscribers
  -> framework binding maps the new state to reactive state
  -> user code re-renders
```

The controller is imperative and synchronous, returning the next `InputState` directly from a call.
Reactivity is added once, in `web-sdk`, via `subscribe(listener)`. Core itself carries none.

## Engine

The engine is Telixon's own work.

The engine ships as the `@telixon/engine` package. The package holds `index.js` and `index.d.ts`
(the accessor API) plus the data modules, all compiled from Google's libphonenumber metadata by a
separate tool. Nothing in it is edited by hand. Changes come from recompiling, bumping provenance,
and releasing an engine version for core to depend on.

The engine is one deterministic finite automaton whose states carry the answers. Google publishes
its metadata as regular expressions, which the compiler turns into a single state graph. The digits
of a number drive one walk, deterministic and backtracking-free. The state the walk ends on is the
key to every answer. Validity, number type, region, and format index are read off this state through
accessors shaped `(segment, state, ...)`, which makes the engine a Moore machine, an automaton whose
output is a function of the state it reaches. One linear-time walk per resolution keeps
per-keystroke work cheap.

The walk opens in a prefix automaton over the calling codes and crosses into the calling code's
segment at the portal state closing it. Each segment is the national automaton of one calling code,
matching the number against every region under it at once. Extension-suspect detection rides the
resolution walk itself, on the branch digits never take.

Two regular expressions built from the metadata run inside the engine, both anchored at the start.
The national-prefix rewrite runs whenever a national-mode input is resolved for a region with a
national-prefix parsing rule. The international-prefix matcher runs on national-mode input for a
region with an international prefix. Core holds six more. Two of them, the end-anchored
extension-suffix capture and the viable-number guard protecting it, port libphonenumber's extension
handling at the pinned commit and run only when the raw string carries a character plain phone input
never contains. Two validate an RFC 3966 `phone-context` parameter and compile on the first one
seen. The last two check a calling code passed as a string and find the letters of a pasted
international number.

The package is a directory plus one module per calling code:

```
data/directory.js          the prefix automaton over calling codes, the region directory, and the reference data every call needs
data/calling-codes/<n>.js  one packed calling code: its state graph, baked validity and number-type verdicts, exact-acceptance terminals, number-type scope per state with per-type profiles of reachable lengths and formats, format leading-digit marks, formats and mask strings
data/regions/<XX>.js       the module of a region's calling code under the region's code
data/non-geographical.js   the nine non-geographical calling codes in one module
data/all-calling-codes.js  every calling code in one module
```

Provenance is the audit trail. The engine package's `PROVENANCE.json` pins the upstream repository,
release, commit, file hash, and coverage, with a hash of every artifact. The file is what lets
accuracy be reproduced.

## Metadata delivery

`@telixon/core` imports the directory statically, which gives every build the calling codes, the
region list, and the reference data every call needs. The tables of a calling code arrive through an
install. `installRegions(US)` adds the module `@telixon/core/regions/US` to the process-wide
registry, where each calling code's segment and formats unpack the first time a number under it is
read and stay cached for the life of the process. Each region shares its module with every region
under its calling code, which makes the calling code the unit of installation.

Four entries cover the ways to install:

- `installRegions(...regions)` from `@telixon/core` takes region modules, one import per region.
- `installAllRegions()` from `@telixon/core/all` carries every calling code inside the bundle.
- `loadAndInstallAllRegions()` from `@telixon/core/all-lazy` imports them through a dynamic
  `import()`, which a bundler splits into one lazy chunk and a server runtime loads on the first
  call.
- `installNonGeographicalCallingCodes()` from `@telixon/core/non-geographical` carries the nine
  non-geographical calling codes, +800 among them, which no region owns and no region module
  carries. The two `all` entries carry them as well.

Reads of a calling code not installed cannot resolve. `parsePhoneNumber`, `matchPhoneNumbers`, the
region queries, and a controller's `getPhoneNumber` throw `CallingCodeNotInstalledError`. The input
controllers keep the digits as typed, name the code in `pendingCallingCode`, and resolve them once
the code is installed. `whenCallingCodeInstalled(callingCode)` resolves at this point, which a field
adapter waits on. `isCallingCodeInstalled(callingCode)` is the synchronous predicate, with
`whenRegionInstalled` and `isRegionInstalled` answering the same for a region.

`index.ts` exports the API together with the install functions. `index.all.ts`, `index.all-lazy.ts`,
and `index.non-geographical.ts` back the three other entries. `scripts/generate-region-modules.ts`
writes a `dist/regions/<XX>.js` module per region, each re-exporting the engine's. Every entry
installs into the same process-wide registry while the rest of the code stays environment-agnostic.
The full detail is in [Install regions](https://telixon.dev/core/install-regions/).

## Resolution

There is one resolution core, which both entry shapes use without duplicating query logic:

- `parsePhoneNumber(input, options)` resolves a complete string in one shot.
- `createInternationalInputController` and `createNationalInputController` resolve incrementally,
  per keystroke.

The `PhoneNumber` query surface (`isValid`, `isValidForRegion`, `isPossible`,
`isPossibleWithReason`, `getValidationError`, `getNumberType`, `getNationalNumber`,
`getCallingCode`, `getExtension`, `getRegion`, `formatE164`, `formatNational`,
`formatInternational`, `formatRfc3966`) consists of pure reads over an already-resolved snapshot.

## Cross-cutting invariants

Layers give structure, while these invariants keep it correct. Accuracy is machine-checked in CI
and the rest are enforced in review.

### Accuracy

`packages/core/conformance` runs the public query methods against Google's libphonenumber across
every supported region, on valid numbers, display spellings, deterministic corruptions, and every
digit prefix. Any divergence fails CI. The allowlist of accepted divergences is empty. The oracle
runs Google's source at the commit the engine was compiled from, as
[conformance/README.md](packages/core/conformance/README.md) describes. The current baseline is on
the [live dashboard](https://proof.telixon.dev/parity.html).

### Performance

The per-keystroke path is hot. The standing rule avoids allocation, regex, and indirection there,
preferring charCode parsing and early exits. Outside hot paths, allocation is fine where it improves
clarity. Review applies the discipline. The benchmark suite (`pnpm bench`) backs it, with
continuous performance regression tracking in CI via CodSpeed.

### Bundle size

The lever for bundle size is tree-shakeable code and tables arriving only with the region modules
the application imports. Each application pays for the regions it installs. `@telixon/core/all-lazy`
keeps even the full set in a content-hashed chunk fetched on the first call. Adding a feature must
not pull unrelated code into a caller's bundle. Measured figures are published at
[proof.telixon.dev/bundle.html](https://proof.telixon.dev/bundle.html).

## Naming

The engine and the entire public API speak in **regions** (`RegionCode`, `REGION_CODES`,
`getRegion`, the `defaultRegion` config, the web-sdk `RegionList`), matching libphonenumber and
ECMAScript `Intl`, where a region is an ISO 3166-1 area, sovereign or not. The term "calling code"
always names the ITU E.164 dial prefix (the `+1` number). "Country code" survives only where
Google's own functions are cited (for example `getCountryCodeForRegion`).

## Engineering standards

The engineering standards, including the module conventions, the class patterns, and the hard rules,
are in [CONTRIBUTING.md](CONTRIBUTING.md).

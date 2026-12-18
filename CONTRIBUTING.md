# Contributing

How to set up, develop, and contribute. For the system architecture, see
[ARCHITECTURE.md](ARCHITECTURE.md).

## Prerequisites

- Node, version pinned in [.nvmrc](.nvmrc) (run `nvm use`).
- pnpm 10 (`corepack enable`).
- git.

## Setup

```
git clone https://github.com/martsinlabs/telixon.git
cd telixon
pnpm install --frozen-lockfile
```

## Project layout

Telixon is a pnpm monorepo. The layout is in [ARCHITECTURE.md](ARCHITECTURE.md#repository-layout).

`examples/angular/material` also feeds the docs site. The docs build compiles it with the Angular
CLI and copies the output into `apps/docs/public/demos` through `scripts/sync-demos.mjs`, where the
Material guide embeds it.

## Development

Run from the repo root:

| Command                      | Does                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm test`                  | unit tests (Vitest), offline                                                           |
| `pnpm lint`                  | ESLint                                                                                 |
| `pnpm lint:fix`              | ESLint with autofix                                                                    |
| `pnpm format`                | Prettier (write)                                                                       |
| `pnpm format:check`          | Prettier (check only, used by CI)                                                      |
| `pnpm typecheck`             | TypeScript, no emit, every workspace project                                           |
| `pnpm typecheck:conformance` | TypeScript for the conformance harness                                                 |
| `pnpm bench`                 | benchmarks on the built packages (`pnpm build` first), console output                  |
| `pnpm bench:report`          | bench + writes `bench.json`, `bench-badge.json`, `benchmark.html`                      |
| `pnpm conformance`           | parity gate against Google libphonenumber (fetches Google source once per commit)      |
| `pnpm fuzz`                  | deterministic differential sweep against the oracle, exhaustive with `FUZZ_AIRTIGHT=1` |
| `pnpm size`                  | `size-limit` budgets for the published entries                                         |
| `pnpm build`                 | build all packages                                                                     |

## Submitting changes

`main` is protected. Every change lands through a pull request. Merges are squash-only, which makes
the pull request title the commit subject on `main`.

1. Branch off `main`.
2. Make your change.
3. Run and pass `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm format`, and `pnpm test`, in CI
   order. For engine or query changes, also run `pnpm conformance`. Fix the root cause and re-run.
   Skip only for pure documentation changes.
4. Push to your fork and open a pull request against `main`. Give it a short, one-line conventional
   title shaped `type(scope): summary`, for example `feat(core): add parsePhoneNumber`.
5. Every CI job must pass on the pull request, with the branch up to date with `main`. The branch
   rules require `verify`, `conformance`, `codspeed`, and `bundle`.
6. Keep the pull request small and single-purpose.

Telixon has a single maintainer who reviews and merges.

## Releasing

Packages release independently. Each release is a changelog cut, a version bump, a tag, and an
automated publish from CI. `main` is protected. Everything except the tag lands through a pull
request.

1. Open a release pull request for the package.
   - Move the `Unreleased` section of `packages/<package>/CHANGELOG.md` under the new version with
     the release date. Add or retarget the comparison links at the bottom of the file.
   - For `@telixon/angular` the major version follows Angular's. The 22.x line targets Angular 22
     alone, while a new Angular major starts a new line. The changelog decides the minor and patch.
   - A pre-release of the next Angular line ships ahead of its Angular major as
     `<major>.0.0-next.N`. The workflow publishes a version with a pre-release identifier under the
     npm tag `next` and every other version under `latest`. The GitHub release carries the
     pre-release mark. The docs of the line live under `/angular/next/` until the stable release
     moves them to the package root.
   - The changelog decides the bump. Entries under `Removed`, or breaking entries under `Changed`,
     make it major, while `Added` makes it minor and `Fixed` alone makes it patch.
   - Set `version` in `packages/<package>/package.json` and refresh the lockfile with
     `pnpm install`.
2. Merge the pull request, then pull `main`.
3. Tag the merge commit as `<package>@v<version>` and push the tag:

   ```sh
   git tag core@v1.0.0 && git push origin core@v1.0.0
   ```

4. The tag triggers `.github/workflows/release-<package>.yml`. It checks the tag against the package
   version, runs the build, typecheck, tests, and the published-types check (the core workflow also
   runs the conformance gate, the web-components workflow its browser suite), then publishes to npm
   as the package's trusted publisher, with provenance, through `scripts/safe-publish.mjs`. The
   publish step stamps the package's measured bundle size into the published manifest as
   `bundleSize`, which the README size badge reads from the registry.
5. Create the GitHub release from the tag, with the changelog section as the body.

`@telixon/web-sdk`, `@telixon/angular`, and `@telixon/web-components` declare `@telixon/core` as a
peer dependency, which puts core first in the release order. `@telixon/angular` and
`@telixon/web-components` declare `@telixon/web-sdk` as a peer dependency the same way, which puts
web-sdk second. Each workflow stops before publishing when a version it needs is not on npm. The
web-components workflow also stops while core or web-sdk carries unreleased changes in its
changelog.

## Engineering standards

These are the canonical engineering standards for Telixon. They are non-negotiable.

### Functions

- One responsibility per function. No "and" in what it does.
- Pure by default, with side effects only at explicit I/O boundaries.
- No boolean flag parameters and no optional parameters changing fundamental behavior. Use separate
  functions.
- Never mutate inputs. Always return new values.

### Types

- String-literal unions for closed-set domain primitives (`RegionCode`, `NumberType`).
- Discriminated unions over optional fields for variants.
- `unknown` + type guards at all system boundaries (binary parsing, user input).
- No `as` casts, no type widening. Fix the root cause.
- Types live close to usage and move to `models/` only when shared across modules.

### Error handling

- Pure functions never throw. Return `null` or a typed `{ ok: true; value } | { ok: false; error }`
  result where failure is meaningful.
- Throw only at unrecoverable system boundaries (corrupt binary data).
- Never swallow errors silently.

### Module organization

- One primary concept per file.
- Each module is self-contained, with its own `models/`, `utils/`, and `index.ts`.
- `index.ts` is a re-export barrel only. No logic.
- Never import a module's internals. Only its `index.ts`.

### Naming

- Public exports must be self-documenting. No abbreviations, no ambiguity.
- Internal names can be shorter but must stay unambiguous in context.

### Public API

- Exports are a contract. Add deliberately, since removal is breaking.
- Never expose internal types through the public API. Define explicit public-facing types.
- Callers must not need to understand internals to use a function correctly.

### Performance

- No unnecessary allocations or copies in hot paths.
- Every dependency must be justified by measurable need.
- Bundle size is a hard constraint.

### Hard rules

- Pure functions or closure factories by default. Classes are allowed only when one of the
  following patterns applies, with the rationale obvious from context:
  - **Polymorphic contract.** Multiple implementations of one interface are selected at runtime
    (for example `InputController` and its `International` / `National` variants).
  - **I/O adapter.** A runtime boundary is bridged behind an interface.
  - **Framework contract.** Angular services, directives, and components are classes because the
    framework's injector and template compiler require them. The class stays a thin shell while
    the logic lives in functions.
  - **Cached interface implementation.** The class exists solely to memoize underlying pure
    functions on a per-instance basis (for example `PhoneNumberView` for `PhoneNumber`). Same
    input must produce the same output across calls. The class adds caching alone.
  - **State machine.** The contract is a sequence of state transitions reached through an
    imperative API (for example `NumberResolver.advance(...)`, `.reset()`, `.snapshot`). The class
    wraps a mutation sequence with no equivalent pure form.
- **No input mutations.** Function arguments are immutable. Always return new values. Module-level
  and per-instance memoization caches are permitted as internal optimizations, provided the cached
  function stays referentially transparent (same key always returns the same value) and inputs are
  never written to.
- No `any`.
- No default exports.
- No silent failures.

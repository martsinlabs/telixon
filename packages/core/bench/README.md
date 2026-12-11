# Benchmarks

The suite compares Telixon against [libphonenumber-js][libphonenumber-js] and
[google-libphonenumber][google-libphonenumber] (a community wrapper around Google's libphonenumber
JavaScript source) across the public query surface, on the same corpus, the same runner, and the
same code path, with every source in this directory.

## Run

```bash
pnpm build         # benchmarks measure the built package
pnpm bench         # console only
pnpm bench:report  # also writes dist/{bench.json, bench-badge.json, benchmark.html}
```

Vitest bench (Tinybench) reports `ops/sec`, mean, p99, and the relative margin of error per library
per operation. Competitor versions are resolved at runtime from `node_modules`, at the versions the
lockfile pins.

## Methodology

Every library runs its built artifact natively. Telixon is imported through the `#dist` specifier,
which resolves to `dist/index.js`, the same file npm consumers install. The root vitest config
externalizes `dist`, which keeps it outside Vite's module runner like a consumer's bundle. The
competitors run their published `node_modules` builds, externalized by default. One guard fails the
suite when `dist` is missing or older than `src`. The parse scenario runs with a lengthened warmup
and sample window so every library reaches steady JIT state before sampling, with the same options
applied to all three adapters.

## Corpus

The corpus is built at startup from the [oracle](../oracle/), Google libphonenumber source at the
engine's pinned commit, filtered to the engine's supported regions with one example number per
region per type. No snapshot sits on disk, which keeps the bench from drifting away from
conformance.

## Scenarios

| Scenario | What is measured                                  | Models                       |
| -------- | ------------------------------------------------- | ---------------------------- |
| `Parse`  | `parsePhoneNumber` only.                          | Standalone parse cost.       |
| `Cold`   | `parse + X`, one method call on the fresh result. | One-shot use.                |
| `Warm`   | Pre-parsed value, method called repeatedly.       | Re-render, change detection. |

`Cold` is the most conservative measurement and anchors `headline.medianColdRatio` in
`dist/bench.json`. The README badge is a static pointer to the dashboard.

Telixon's `PhoneNumber` memoizes derived values, while competitors recompute on every call. Where
libphonenumber-js stores a field as a direct property after parse (`nationalNumber`,
`countryCallingCode`, `number`, `country`), the warm comparison is a property read against
Telixon's cached method call. The dashboard shows the current numbers.

## Files

| File                                                           | Role                                                                                                                                                                     |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `hotpath.bench.ts`                                             | the parse workload plus 11 cold and 11 warm workloads                                                                                                                    |
| `input-controller.bench.ts`                                    | Telixon only, with type-through, the query suite per keystroke, backspace, an undo and redo cycle, and a full unwind, since competitor formatters have no comparable API |
| `competitors.ts`                                               | three adapters over one `PhoneLibraryAdapter` interface                                                                                                                  |
| `corpus.ts`                                                    | live corpus build from the oracle                                                                                                                                        |
| `measure-keystroke-latency.ts`                                 | per-keystroke insert latency distribution, written to `dist/keystroke-latency.json`                                                                                      |
| `artifacts.ts`, `emit-artifacts.ts`, `benchmark.template.html` | the JSON and HTML emitter                                                                                                                                                |
| `consume.ts`                                                   | sinks a result so V8 cannot drop the work, at a constant cost across libraries                                                                                           |
| `require-fresh-dist.ts`                                        | fails the suite when `dist` is missing or older than `src`                                                                                                               |

## Caveats

Absolute numbers vary by hardware. Ratios are more stable.

[libphonenumber-js]: https://github.com/catamphetamine/libphonenumber-js
[google-libphonenumber]: https://github.com/ruimarinho/google-libphonenumber

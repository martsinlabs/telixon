# Conformance

The harness proves Telixon's public query methods match [Google libphonenumber][lpn], the reference
implementation, across every supported region and every non-geographical calling code, on valid
numbers, on every display spelling of them, on their extension spellings, on deterministic
corruptions of them, and on every digit prefix of them.

## Run

```bash
pnpm conformance        # the gates, failing on any divergence
```

Full report with sample mismatches:

```bash
npx vitest run --config vitest.conformance.config.ts --disableConsoleIntercept
```

`pnpm test` excludes it, which keeps the unit suite fast and offline.

## Version-matched oracle

Google publishes no npm package. Its JS port lives as Closure-coupled source in the repo. The oracle
fetches this source at the same commit the engine was compiled from (the `PROVENANCE.json` of
the `@telixon/engine` package) and runs it on `google-closure-library`. Sources are cached under
`.cache/<commit>/`, leaving only the first run in need of network.

Because the oracle and the engine share one commit, there is no metadata version drift. Any
mismatch is a real engine difference.

Google names the region of a number under a non-geographical calling code (`+800`, for example)
`001`. Telixon reports no region for such a number. The oracle answers `null` there, keeping the
comparison in Telixon's vocabulary, as it does when it maps Google's `INVALID_COUNTRY_CODE` to
`INVALID_CALLING_CODE`.

## How it works

```
corpus --> for each number --> oracle  (Google's answer)
                          \--> subject (Telixon's answer)
                                  \--> compare --> report --> gate
```

The oracle and the example corpus live in `../oracle/` (shared with the bench so both consume the
exact same Google source). The conformance corpus is derived from the examples in `corpus/`.

| File                     | Role                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `corpus/`                | builds the case corpus of examples, display, URI-parameter, extension and alpha variants, and mutations |
| `subject.ts`             | runs Telixon over an input                                                                              |
| `compare.ts`             | diffs the two sides, aggregates per-method match rates                                                  |
| `differential.ts`        | one-input comparison against Google, shared by the fuzz sweep and the case-coverage gate                |
| `prefix-sweep.ts`        | per-digit-prefix possibility comparison                                                                 |
| `valid-for-region.ts`    | corpus and per-case isValidForRegion set comparison                                                     |
| `number-match.ts`        | grades deterministic pairs against the oracle's isNumberMatch                                           |
| `number-reader.ts`       | walks a number through the engine position by position, for the enumerators                             |
| `enumeration-domain.ts`  | the regions, calling codes, and non-geographical calling codes every sweep covers                       |
| `number-enumerator.ts`   | the distinct inputs of the fuzz sweep, as a map from an index to a number                               |
| `airtight-enumerator.ts` | every deciding-digit combination per calling code and length, exactly once                              |
| `case-coverage.ts`       | one example number per distinct case the engine can produce                                             |
| `fuzz.ts`                | the differential fuzzer, distinct by default and airtight with `FUZZ_AIRTIGHT=1`                        |
| `report.ts`              | formats the report                                                                                      |
| `describe-origin.ts`     | prints the region or non-geographical calling code a case derives from                                  |
| `known-divergences.ts`   | the allowlist of accepted mismatches, kept empty, and its audit                                         |
| `models.ts`              | shared types (`Mismatch`, `MethodReport`, `MethodName`, ...)                                            |
| `artifacts.ts`           | writes `parity.json`, `parity-badge.json`, `parity.html`                                                |
| `as-you-type.ts`         | per-keystroke measurement against Google's `AsYouTypeFormatter`                                         |
| `parity.template.html`   | HTML template for the dashboard                                                                         |

`pnpm conformance` runs every `*.test.ts` in this directory, six gates in one run:

| Gate                             | Checks                                                                                                                                                                              |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `conformance.test.ts`            | the corpus, number matching, the prefix sweep, isValidForRegion, getCallingCodeForRegion, the non-geographical calling code set, and the formatting of possible but invalid numbers |
| `case-coverage.test.ts`          | one number from every case the engine can produce, lengths 1-15                                                                                                                     |
| `controller-consistency.test.ts` | `getPhoneNumber` of a controller equals `parsePhoneNumber` of the displayed value                                                                                                   |
| `digit-scripts.test.ts`          | the three non-ASCII digit scripts Google maps, one example per region and non-geographical calling code                                                                             |
| `number-enumerator.test.ts`      | the fuzz enumerator is a bijection over its domain                                                                                                                                  |
| `airtight-enumerator.test.ts`    | the airtight enumerator covers every deciding-digit combination once                                                                                                                |

## Reading the report

```
oracle and engine pinned to google/libphonenumber@<commit> · no metadata drift
<N> cases · <compared> compared · <covered>/<total> regions · <covered>/<total> non-geographical calling codes · <skipped> skipped
  <kind>=<count> · ...
  google-rejected mutations judged not possible: <agreed>/<total>

  <method>  <rate>  (<matched>/<total>)
```

The header shows the shared commit, coverage, and the corpus composition by case kind, where
`skipped` counts the example or display-variant inputs the oracle could not parse and must be zero.
Each method gets one line with its match rate and `(matched / total)`. Any mismatch prints an
indented line, where `expected` is Google and `actual` is Telixon. The prefix sweep prints its own
block after the table.

## Gate

The corpus gate asserts an exact match against the oracle. The allowlist of accepted mismatches
in `known-divergences.ts` is empty. The gate fails on:

- any mismatch absent from the allowlist, a real regression
- any allowlist entry no longer occurring, a stale entry to remove

It also checks coverage, with every case kind populated, zero skipped inputs, every region and every
non-geographical calling code covered, and the non-geographical calling codes equal to Google's
global network calling codes.

Mutated inputs Google refuses to parse have no method-level oracle. For those, the contract is
agreement on rejection, where Telixon, which never throws on bad input, must judge the same input
not possible. Mutated inputs Telixon considers possible while Google rejects them at parse fail the
gate.

## isValidForRegion

`valid-for-region.ts` compares `isValidForRegion` against Google's `isValidNumberForRegion` as its
own axis, since the method takes a region argument. For each input, both sides report the subset of
candidate regions the number is valid for. The sets must match verbatim. Candidates are the
regions sharing the input's calling code (the only regions where the answer is non-trivial) plus two
fixed foreign probes confirming the cross-calling-code guard returns false on both sides. No region
shares a non-geographical calling code, which leaves its numbers the two probes.

Two sweeps run in the gate:

- The corpus sweep runs every corpus case over its region cluster.
- The case-coverage sweep runs one number per distinct engine case (lengths 1-15).
  `isValidForRegion` is a pure function of the end state, the national length, and the region, which
  makes this sweep cover the method's entire reachable domain.

Inputs Google rejects at parse follow the rejection contract, where Telixon must judge them valid
for no candidate. Mismatches feed the same allowlist audit as every other axis.

## Per-keystroke values

`measureAsYouType` (in `as-you-type.ts`) replays each corpus number one character at a time through
both input controllers, international and national, and compares the live value at every keystroke
against Google's `AsYouTypeFormatter`. The controllers and `formatInternational` / `formatNational`
share one format selector, which renders a complete number identically, while grouping is applied
progressively during typing. The run prints this as a measurement the gate ignores.

## Baseline

The latest run is published on the [live dashboard](https://proof.telixon.dev/parity.html).
Reproduce it locally with `pnpm conformance`.

## Corpus

Every case derives deterministically from Google's example numbers (one per region or
non-geographical calling code per type), which leaves no snapshot to drift and no randomness in the
gate. One case is one exact input string parsed under identical conditions on both sides.

| Family            | Kinds                                                                                                                                                                                                                                                                                                        | Contract                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `example`         | `example`, the canonical E.164                                                                                                                                                                                                                                                                               | both sides parse, all methods compared                                                     |
| `display-variant` | `international-display`, `national-display` (parsed with the region), `rfc3966-uri`, `rfc3966-isub`, `rfc3966-phone-context`, `rfc3966-phone-context-extension`, `rfc3966-domain-context`, `alpha-vanity`, `extension-explicit-label`, `extension-ambiguous-label`, `extension-rfc3966`, `whitespace-padded` | both sides parse, all methods compared                                                     |
| `mutation`        | `truncated` (1-3 digits), `extended` (1-2 digits), `first-national-digit-mutated`, `national-without-region`, `unassigned-calling-code`, `trailing-letters`, `rfc3966-empty-context`                                                                                                                         | all methods compared, with an input Google rejects at parse judged not possible by Telixon |

Because the comparison is differential, a mutation landing on a valid number stays a case, with both
sides required to agree on whatever the verdict is.

The prefix sweep adds one more axis, where every digit prefix of every example is parsed by both
sides and `isPossibleWithReason` must match verbatim, prefix by prefix. This is the verdict surface
the input controllers expose per keystroke.

[lpn]: https://github.com/google/libphonenumber

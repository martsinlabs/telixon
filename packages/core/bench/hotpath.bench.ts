import { afterAll, bench, describe } from 'vitest';
import { ADAPTERS, type PhoneLibraryAdapter } from './competitors';
import { consume, flushSink } from './consume';
import { CORPUS } from './corpus';

afterAll(flushSink);

const QUERY_METHODS = [
  'isValid',
  'isPossible',
  'isPossibleWithReason',
  'getNumberType',
  'getNationalNumber',
  'getCallingCode',
  'getRegion',
  'formatE164',
  'formatRfc3966',
  'formatNational',
  'formatInternational',
] as const;
type QueryMethod = (typeof QUERY_METHODS)[number];

function call(adapter: PhoneLibraryAdapter, method: QueryMethod, parsed: unknown): void {
  consume((adapter[method] as (value: unknown) => unknown)(parsed));
}

// ── Parse ────────────────────────────────────────────────

// The tightest loop in the suite needs a long warmup to reach steady JIT state; default-length
// runs publish under-optimized samples with inflated variance. Applied to every adapter alike.
const PARSE_BENCH_OPTIONS = { warmupTime: 1000, time: 3000 } as const;

describe('parsePhoneNumber (corpus pass)', () => {
  for (const adapter of ADAPTERS) {
    bench(
      adapter.name,
      () => {
        for (const entry of CORPUS) consume(adapter.parse(entry.e164, entry.region));
      },
      PARSE_BENCH_OPTIONS,
    );
  }
});

// ── Cold ─────────────────────────────────────────────────

for (const method of QUERY_METHODS) {
  describe(`parse + ${method} (cold)`, () => {
    for (const adapter of ADAPTERS) {
      bench(adapter.name, () => {
        for (const entry of CORPUS) {
          const parsed = adapter.parse(entry.e164, entry.region);
          call(adapter, method, parsed);
        }
      });
    }
  });
}

// ── Warm ─────────────────────────────────────────────────

const parsedByAdapter = new Map<string, readonly unknown[]>();
for (const adapter of ADAPTERS) {
  parsedByAdapter.set(
    adapter.name,
    CORPUS.map((entry) => adapter.parse(entry.e164, entry.region)),
  );
}

for (const method of QUERY_METHODS) {
  describe(`${method} (warm, pre-parsed)`, () => {
    for (const adapter of ADAPTERS) {
      const parsedEntries = parsedByAdapter.get(adapter.name)!;
      bench(adapter.name, () => {
        for (const parsed of parsedEntries) call(adapter, method, parsed);
      });
    }
  });
}

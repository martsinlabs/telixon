import { afterAll, test, type Bench, type BenchRegistration, type BenchRunOptions } from 'vitest';
import { ADAPTERS, type PhoneLibraryAdapter } from './competitors';
import { consume, flushSink } from './consume';
import { CORPUS } from './corpus';
import { BENCH_TEST_TIMEOUT } from './test-timeout';

afterAll(flushSink);

// Every sample calls the sink once per corpus entry. A local binding keeps the export getter of Vite's module runner out of the measurement.
const sinkResult = consume;

// Runs the adapters of one workload against each other. Under CodSpeed only telixon runs, and a lone registration runs on its own since the comparison needs two.
async function runAdapters(
  bench: Bench,
  registrations: readonly BenchRegistration<string>[],
  options: BenchRunOptions = {},
): Promise<void> {
  const [single] = registrations;
  if (single !== undefined && registrations.length === 1) await single.run(options);
  else await bench.compare(...registrations, options);
}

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
  sinkResult((adapter[method] as (value: unknown) => unknown)(parsed));
}

// ── Parse ────────────────────────────────────────────────

// The tightest loop in the suite needs a long warmup to reach steady JIT state; default-length
// runs publish under-optimized samples with inflated variance. Applied to every adapter alike.
const PARSE_RUN_OPTIONS = { warmupTime: 1000, time: 3000 } as const;

test('parsePhoneNumber (corpus pass)', { timeout: BENCH_TEST_TIMEOUT }, async ({ bench }) => {
  await runAdapters(
    bench,
    ADAPTERS.map((adapter) =>
      bench(adapter.name, () => {
        for (const entry of CORPUS) sinkResult(adapter.parse(entry.e164, entry.region));
      }),
    ),
    PARSE_RUN_OPTIONS,
  );
});

// ── Cold ─────────────────────────────────────────────────

for (const method of QUERY_METHODS) {
  test(`parse + ${method} (cold)`, { timeout: BENCH_TEST_TIMEOUT }, async ({ bench }) => {
    await runAdapters(
      bench,
      ADAPTERS.map((adapter) =>
        bench(adapter.name, () => {
          for (const entry of CORPUS) {
            const parsed = adapter.parse(entry.e164, entry.region);
            call(adapter, method, parsed);
          }
        }),
      ),
    );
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
  test(`${method} (warm, pre-parsed)`, { timeout: BENCH_TEST_TIMEOUT }, async ({ bench }) => {
    await runAdapters(
      bench,
      ADAPTERS.map((adapter) => {
        const parsedEntries = parsedByAdapter.get(adapter.name)!;
        return bench(adapter.name, () => {
          for (const parsed of parsedEntries) call(adapter, method, parsed);
        });
      }),
    );
  });
}

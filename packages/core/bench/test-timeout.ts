// Under CodSpeed the measured call of a corpus pass runs instrumented and takes about a minute on a
// GitHub runner. Vitest gives a bench test 60 seconds unless the test asks for more.
export const BENCH_TEST_TIMEOUT = 300_000;

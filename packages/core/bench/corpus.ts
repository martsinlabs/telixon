import { type RegionCode } from '@telixon/engine';
import { buildCorpus, loadOracle } from '../oracle';

export interface CorpusEntry {
  readonly e164: string;
  readonly region: RegionCode;
}

const oracle = await loadOracle();

// The bench parses every example with its region; a non-geographical calling code has none, which keeps the bench corpus unchanged.
export const CORPUS: readonly CorpusEntry[] = buildCorpus(oracle).flatMap((entry) =>
  entry.region === null ? [] : [{ e164: entry.e164, region: entry.region }],
);

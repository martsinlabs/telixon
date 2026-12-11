import { CorpusEntry } from '../oracle';

// Printed for a case tied to no example.
const NO_ORIGIN = '-';

// Where a case comes from, for the report: its region, or its non-geographical calling code behind a +, or a dash for a standalone case.
export function describeOrigin(source: CorpusEntry | null): string {
  if (source === null) return NO_ORIGIN;
  return source.region ?? `+${source.callingCode}`;
}

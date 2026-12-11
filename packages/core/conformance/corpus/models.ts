import { RegionCode } from '@telixon/core';
import { CorpusEntry, MethodResults } from '../../oracle';

// The family decides the comparison contract: 'example'/'display-variant' must parse on both sides; 'mutation' may be Google-rejected, and Telixon must then judge it not possible.
export type CorpusCaseFamily = 'example' | 'display-variant' | 'mutation';

export type CorpusCaseKind =
  // family 'example': a Google example number, canonical E.164.
  | 'example'
  // family 'display-variant': the same number in another spelling a user could paste.
  | 'international-display'
  | 'national-display'
  | 'rfc3966-uri'
  | 'rfc3966-isub'
  | 'rfc3966-phone-context'
  | 'rfc3966-phone-context-extension'
  | 'rfc3966-domain-context'
  | 'alpha-vanity'
  | 'extension-explicit-label'
  | 'extension-ambiguous-label'
  | 'extension-rfc3966'
  | 'whitespace-padded'
  // family 'mutation': a deterministic corruption of the example.
  | 'truncated'
  | 'extended'
  | 'first-national-digit-mutated'
  | 'unassigned-calling-code'
  | 'national-without-region'
  | 'trailing-letters'
  | 'rfc3966-empty-context';

// One conformance case: an exact input string both sides parse under identical conditions.
export interface CorpusCase {
  readonly family: CorpusCaseFamily;
  readonly kind: CorpusCaseKind;
  // The exact string both sides parse.
  readonly input: string;
  // Region both sides parse with, for inputs written in national form.
  readonly defaultRegion?: RegionCode;
  // The Google example the case derives from, which names the region or the non-geographical calling code the case belongs to; null for a standalone case.
  readonly source: CorpusEntry | null;
}

// An example together with Google's rendering of it: the shared base every derivation starts from.
export interface RenderedExample {
  readonly example: CorpusEntry;
  readonly rendered: MethodResults;
}

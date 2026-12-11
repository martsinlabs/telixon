import { getRegistry } from '@telixon/core/registry';
import {
  getRegionNationalPrefixRules,
  getRegionStripFirstDigitMask,
  getRegionStripLengthMask,
  Metadata,
  NationalPrefixRules,
  normalizeNationalNumber,
  Segment,
} from '@telixon/engine';
import { isGeneralDescExactMatch } from './utils/resolve-exact-matched-types';
import { walkEndState } from './utils/walk-end-state';

// libphonenumber parseHelper adopts the stripped number only when its length verdict is IS_POSSIBLE or TOO_LONG; a short/local-only result keeps the prefix. The engine's strip mask holds the adopted lengths up to 31, and every longer number is too long.
function strippedLengthAcceptable(metadata: Metadata, regionIndex: number, length: number): boolean {
  const stripMask: number = getRegionStripLengthMask(metadata, regionIndex);
  if (length > 31) return stripMask !== 0;
  return ((stripMask >>> length) & 1) === 1;
}

// libphonenumber maybeStripNationalPrefixAndCarrierCode: strip the national prefix, keeping the original only when it matches the general desc and the stripped form does not. No length guard. `segment` is the calling code's, where both forms are judged.
export function stripNationalPrefix(
  nationalDigits: string,
  originalEndState: number,
  segment: Segment,
  regionIndex: number,
): string | null {
  if (regionIndex < 0 || nationalDigits.length === 0) return null;

  const { metadata } = getRegistry();

  // Quick reject: the first digit cannot start this territory's nationalPrefixForParsing.
  const leadMask: number = getRegionStripFirstDigitMask(metadata, regionIndex);
  if (((leadMask >>> (nationalDigits.charCodeAt(0) - 48)) & 1) === 0) return null;

  const prefixRules: NationalPrefixRules | undefined = getRegionNationalPrefixRules(metadata, regionIndex);
  if (prefixRules === undefined) return null;

  const candidate: string = normalizeNationalNumber(nationalDigits, prefixRules).normalizedDigits;
  if (candidate === nationalDigits) return null;

  // Viability rule: keep the original when it matches the general desc entirely and the candidate does not.
  if (isGeneralDescExactMatch(segment, originalEndState, nationalDigits.length, regionIndex)) {
    const candidateEndState: number = walkEndState(segment, 0, candidate);
    if (!isGeneralDescExactMatch(segment, candidateEndState, candidate.length, regionIndex)) return null;
  }

  return candidate;
}

// The strip above plus the parseHelper length guard: returns the digits to re-walk, or null when the original number stands.
export function applyNationalPrefixStrip(
  nationalDigits: string,
  originalEndState: number,
  segment: Segment,
  regionIndex: number,
): string | null {
  const candidate: string | null = stripNationalPrefix(nationalDigits, originalEndState, segment, regionIndex);
  if (candidate === null) return null;
  if (!strippedLengthAcceptable(getRegistry().metadata, regionIndex, candidate.length)) return null;
  return candidate;
}

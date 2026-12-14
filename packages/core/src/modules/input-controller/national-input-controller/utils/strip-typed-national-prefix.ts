import { getRegistry } from '@telixon/core/registry';
import {
  getRegionStripFirstDigitMask,
  NationalPrefixRules,
  NormalizedNationalNumber,
  normalizeNationalNumber,
  Segment,
} from '@telixon/engine';
import { leadsToRegionNumber } from '../../../number-resolver/utils/leads-to-region-number';

/** The typed national digits read for the field. */
export interface TypedNationalDigits {
  /** The digits the resolver walks and validates. */
  readonly normalizedDigits: string;
  /** The digits the mask shows: the typed digits when nothing was stripped. */
  readonly displayDigits: string;
  /** The typed digits begin with the region's national prefix and the strip took it. */
  readonly nationalPrefixTyped: boolean;
  /** How many typed digits the strip took before the first one the display keeps. */
  readonly frontLength: number;
  /** The display caret for every typed caret, from the strip; null while the display digits are the typed digits. */
  readonly displayCaretByTyped: readonly number[] | null;
}

function asTyped(typedDigits: string): TypedNationalDigits {
  return {
    normalizedDigits: typedDigits,
    displayDigits: typedDigits,
    nationalPrefixTyped: false,
    frontLength: 0,
    displayCaretByTyped: null,
  };
}

// The typed digits before the first one with a display digit of its own.
function countFrontDigits(displayCaretByTyped: readonly number[]): number {
  let count = 0;
  while (count + 1 < displayCaretByTyped.length && displayCaretByTyped[count + 1] === 0) count++;
  return count;
}

// Strips the national prefix and a carrier code the way parsePhoneNumber does, with the viability test of
// libphonenumber read for a number still being typed: the typed digits stay whole when their stripped form
// leads to no number of the region while they themselves still do. In Lithuania 800 12 345 keeps its 8, which
// doubles as the old national prefix, where 8 612 34567 loses it. The prefix counts as typed only when the strip took it.
export function stripTypedNationalPrefix(
  typedDigits: string,
  prefixRules: NationalPrefixRules | undefined,
  segment: Segment | null,
  regionIndex: number,
): TypedNationalDigits {
  if (typedDigits.length === 0 || prefixRules === undefined || segment === null) return asTyped(typedDigits);

  // A first digit no prefix of the region starts with leaves nothing to strip.
  const firstDigit: number = typedDigits.charCodeAt(0) - 48;
  if (((getRegionStripFirstDigitMask(getRegistry().metadata, regionIndex) >>> firstDigit) & 1) === 0) {
    return asTyped(typedDigits);
  }

  const normalized: NormalizedNationalNumber = normalizeNationalNumber(typedDigits, prefixRules, {
    collectDisplayBoundaries: true,
  });
  if (normalized.normalizedDigits === typedDigits) return asTyped(typedDigits);
  if (
    !leadsToRegionNumber(segment, normalized.normalizedDigits, regionIndex) &&
    leadsToRegionNumber(segment, typedDigits, regionIndex)
  ) {
    return asTyped(typedDigits);
  }

  const nationalPrefix: string | undefined = prefixRules.nationalPrefix;
  const displayCaretByTyped: readonly number[] = normalized.displayCaretByTyped!;
  return {
    normalizedDigits: normalized.normalizedDigits,
    displayDigits: normalized.displayDigits,
    nationalPrefixTyped:
      nationalPrefix !== undefined && nationalPrefix !== '' && typedDigits.startsWith(nationalPrefix),
    frontLength: countFrontDigits(displayCaretByTyped),
    displayCaretByTyped,
  };
}

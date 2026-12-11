import {
  getSegmentVerdict,
  getVerdictTypeId,
  NO_REGION,
  NUMBER_TYPE_BY_TYPE_ID,
  NumberType,
  VERDICT_LENGTH_COUNT,
} from '@telixon/engine';
import { resolveRegionIndex } from '../../number-resolver/utils/resolve-region-code';
import { ResolvedPhoneNumber } from '../models';
import { numberTypeForRegion } from './number-type-for-region';

// Explicit resolution for the queries the baked verdicts do not cover: a region or number-type filter, and strict mode. The matched row is read by index, which keeps a non-geographical calling code in the check.
function getNumberTypeResolved(resolved: ResolvedPhoneNumber): NumberType {
  const regionIndex: number = resolveRegionIndex(resolved);
  if (regionIndex === NO_REGION) return 'UNKNOWN';

  return numberTypeForRegion(resolved, regionIndex) ?? 'UNKNOWN';
}

// libphonenumber getNumberType: one baked verdict lookup on the unfiltered path.
export function getNumberType(resolved: ResolvedPhoneNumber): NumberType {
  const { segment, nationalDigits, endState, regionFilter, numberTypeFilter, strict, defaultRegionIndex } = resolved;
  const length: number = nationalDigits.length;

  if (length >= VERDICT_LENGTH_COUNT) return 'UNKNOWN';

  // Strict mode validates against the configured region only (libphonenumber isValidNumberForRegion).
  if (strict && defaultRegionIndex !== -1) {
    return numberTypeForRegion(resolved, defaultRegionIndex) ?? 'UNKNOWN';
  }

  // Verdicts live in the calling code's segment; a walk still spelling the calling code has none. The verdict's type id names the public type, UNKNOWN and FIXED_LINE_OR_MOBILE included.
  if (regionFilter === null && numberTypeFilter === null && segment !== null) {
    return NUMBER_TYPE_BY_TYPE_ID[getVerdictTypeId(getSegmentVerdict(segment, endState, length))]!;
  }

  return getNumberTypeResolved(resolved);
}

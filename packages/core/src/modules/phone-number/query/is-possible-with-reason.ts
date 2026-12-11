import { containsLength } from '@telixon/engine';
import {
  PossibilityLengthMasks,
  resolvePossibilityLengthMasks,
} from '../../number-resolver/utils/resolve-possibility-length-masks';
import { resolvePrimaryRegionIndex } from '../../number-resolver/utils/resolve-primary-region-index';
import { PossibilityResult, ResolvedPhoneNumber } from '../models';
import { validationResultFromLength } from './validation-result-from-length';

export function isPossibleWithReason(resolved: ResolvedPhoneNumber): PossibilityResult {
  const { nationalDigits, segment, callingCodeState, defaultRegionIndex, regionFilter, numberTypeFilter } = resolved;

  // Digits after '+' spelling only part of a calling code never crossed into a segment; libphonenumber
  // rejects such a number at parse.
  if (callingCodeState !== -1 && segment === null) return 'INVALID_CALLING_CODE';

  const regionIndex: number = resolvePrimaryRegionIndex(callingCodeState, defaultRegionIndex);
  if (regionIndex < 0) return 'INVALID_CALLING_CODE';

  const length: number = nationalDigits.length;
  // Beyond every valid national length; guard before containsLength, whose `1 << length` wraps past 31.
  if (length >= 32) return 'TOO_LONG';

  const masks: PossibilityLengthMasks = resolvePossibilityLengthMasks(
    callingCodeState,
    defaultRegionIndex,
    regionFilter,
    numberTypeFilter,
  );

  // Active filters that leave no possible length at all exclude the whole calling code (Telixon extension).
  if ((regionFilter !== null || numberTypeFilter !== null) && masks.national === 0 && masks.localOnly === 0) {
    return 'INVALID_CALLING_CODE';
  }

  // Lengths valid only locally (never nationally) report as locally possible: libphonenumber testNumberLength.
  const localOnlyMask: number = masks.localOnly & ~masks.national;
  if (containsLength(localOnlyMask, length)) return 'IS_POSSIBLE_LOCAL_ONLY';

  if (masks.national === 0) return 'INVALID_LENGTH';
  return validationResultFromLength(masks.national, length);
}

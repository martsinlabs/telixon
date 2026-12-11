import { containsLength, getMaxLength, Segment } from '@telixon/engine';
import { stripNationalPrefix } from './apply-national-prefix-strip';
import { getAllowedLengthMask } from './utils/get-allowed-length-mask';
import { isGeneralDescExactMatch } from './utils/resolve-exact-matched-types';
import { walkEndState } from './utils/walk-end-state';

// libphonenumber maybeExtractCountryCode (FROM_NUMBER_WITHOUT_PLUS_SIGN): national digits that redundantly
// begin with the region's own calling code. Strip it when the remainder parses better (matches the
// region pattern where the full number did not, or the full number is too long); else null. `segment`
// is the region's calling-code segment, where both forms are judged.
export function applyLeadingCallingCodeStrip(
  nationalDigits: string,
  segment: Segment,
  callingCode: string,
  regionIndex: number,
): string | null {
  if (regionIndex < 0 || callingCode.length === 0) return null;
  if (!nationalDigits.startsWith(callingCode) || nationalDigits.length === callingCode.length) return null;

  const afterCode: string = nationalDigits.slice(callingCode.length);

  // The remainder libphonenumber adopts is the one with its national prefix stripped (no length guard).
  const strippedRemainder: string | null = stripNationalPrefix(
    afterCode,
    walkEndState(segment, 0, afterCode),
    segment,
    regionIndex,
  );
  const remainder: string = strippedRemainder ?? afterCode;

  const fullMatches: boolean = isGeneralDescExactMatch(
    segment,
    walkEndState(segment, 0, nationalDigits),
    nationalDigits.length,
    regionIndex,
  );
  const remainderMatches: boolean = isGeneralDescExactMatch(
    segment,
    walkEndState(segment, 0, remainder),
    remainder.length,
    regionIndex,
  );

  const nationalMask: number = getAllowedLengthMask(regionIndex, null, null);
  const fullTooLong: boolean =
    nationalMask !== 0 &&
    !containsLength(nationalMask, nationalDigits.length) &&
    nationalDigits.length > getMaxLength(nationalMask);

  if ((!fullMatches && remainderMatches) || fullTooLong) return remainder;
  return null;
}

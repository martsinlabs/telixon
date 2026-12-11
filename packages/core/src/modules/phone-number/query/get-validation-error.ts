import { getRegistry } from '@telixon/core/registry';
import {
  getMaxLength,
  getMinLength,
  getRegionCallingCodeIndex,
  getRegionNationalPrefix,
  isFormatNationalPrefixOptional,
} from '@telixon/engine';
import { ResolvedNumberState, resolveNumber } from '../../number-resolver/resolve-number';
import { EVERY_FORMAT_MASK } from '../../number-resolver/utils/every-format-mask';
import {
  PossibilityLengthMasks,
  resolvePossibilityLengthMasks,
} from '../../number-resolver/utils/resolve-possibility-length-masks';
import { resolvePrimaryRegionIndex } from '../../number-resolver/utils/resolve-primary-region-index';
import { resolveSatisfiedFormatMask } from '../../number-resolver/utils/resolve-satisfied-format-mask';
import { selectNationalFormatIndex } from '../../number-resolver/utils/select-national-format';
import { PossibilityResult, ResolvedPhoneNumber, ValidationError } from '../models';
import { toResolvedPhoneNumber } from '../to-resolved-phone-number';
import { getNumberType } from './get-number-type';
import { getPossibleLengths } from './get-possible-lengths';

/** Returns the highest-precedence validation error for the resolved number, or `null` when none apply. */
export function getValidationError(
  resolved: ResolvedPhoneNumber,
  reason: PossibilityResult,
  valid: boolean,
): ValidationError | null {
  const {
    nationalDigits,
    callingCode,
    callingCodeState,
    defaultRegionIndex,
    regionFilter,
    numberTypeFilter,
    nationalPrefixPresent,
    readAsNational,
    callingCodeSeeded,
  } = resolved;

  // No national digits behind no typed calling code is an empty input, whether or not a default region implies one.
  if (nationalDigits.length === 0 && (callingCode.length === 0 || callingCodeSeeded || readAsNational)) {
    return { kind: 'EMPTY' };
  }

  if (reason === 'INVALID_CALLING_CODE') return { kind: 'INVALID_CALLING_CODE' };

  // Detect a typed national prefix before the length verdicts, which would misread the extra digits.
  if (callingCodeSeeded && !valid) {
    const nationalPrefixPresentError: ValidationError | null = detectNationalPrefixPresent(resolved);
    if (nationalPrefixPresentError !== null) return nationalPrefixPresentError;
  }

  const regionIndex: number = resolvePrimaryRegionIndex(callingCodeState, defaultRegionIndex);
  // The same masks the possibility check read, which keeps the reported lengths in agreement with the reason.
  const masks: PossibilityLengthMasks = resolvePossibilityLengthMasks(
    callingCodeState,
    defaultRegionIndex,
    regionFilter,
    numberTypeFilter,
  );
  const nationalMask: number = masks.national;

  if (reason === 'TOO_SHORT') return { kind: 'TOO_SHORT', minLength: getMinLength(nationalMask) };
  if (reason === 'TOO_LONG') return { kind: 'TOO_LONG', maxLength: getMaxLength(nationalMask) };
  if (reason === 'INVALID_LENGTH') return { kind: 'INVALID_LENGTH', possibleLengths: getPossibleLengths(nationalMask) };

  // A local-only length, such as a subscriber number without its area code, is an incomplete number.
  if (!valid)
    return reason === 'IS_POSSIBLE_LOCAL_ONLY' ? { kind: 'POSSIBLE_LOCAL_ONLY' } : { kind: 'PATTERN_MISMATCH' };

  // International input legitimately omits the trunk prefix; only national-mode input can be missing it.
  if (readAsNational && !nationalPrefixPresent) {
    return detectNationalPrefixMissing(resolved, regionIndex);
  }

  return null;
}

/** Returns `NATIONAL_PREFIX_MISSING` when the matching format requires the national prefix and the typed digits omit it; otherwise `null`. */
function detectNationalPrefixMissing(resolved: ResolvedPhoneNumber, regionIndex: number): ValidationError | null {
  const registry = getRegistry();
  if (regionIndex < 0) return null;

  const nationalPrefix: string | undefined = getRegionNationalPrefix(registry.metadata, regionIndex);
  if (!nationalPrefix) return null;

  const callingCodeIndex: number = getRegionCallingCodeIndex(registry.metadata, regionIndex);
  const satisfiedFormatMask: number = resolveSatisfiedFormatMask(registry.segmentOf(callingCodeIndex), resolved);
  const formatPosition: number = selectNationalFormatIndex(
    callingCodeIndex,
    satisfiedFormatMask,
    resolved.nationalDigits.length,
    false,
    EVERY_FORMAT_MASK,
  );
  if (formatPosition < 0) return null;

  if (isFormatNationalPrefixOptional(registry.formatsOf(callingCodeIndex), formatPosition)) return null;

  return { kind: 'NATIONAL_PREFIX_MISSING', expectedPrefix: nationalPrefix };
}

/** Returns `NATIONAL_PREFIX_PRESENT` when the parse-side read drops leading national-dialing digits and the remainder is a valid number; otherwise `null`. */
function detectNationalPrefixPresent(resolved: ResolvedPhoneNumber): ValidationError | null {
  const { nationalDigits, callingCode, defaultRegionIndex, regionFilter, numberTypeFilter, strict } = resolved;
  if (nationalDigits.length === 0 || callingCode === '') return null;

  // Parse-side read of the same digits; only a strict-suffix result names a droppable leading chunk.
  const reparsed: ResolvedNumberState = resolveNumber({
    input: `+${callingCode}${nationalDigits}`,
    hasLeadingPlus: true,
    seedCallingCodeIndex: -1,
    defaultRegionIndex,
    regionFilter,
    numberTypeFilter,
    strict,
  });
  const reparsedDigits: string = reparsed.snapshot.nationalDigits;
  if (reparsedDigits === nationalDigits || !nationalDigits.endsWith(reparsedDigits)) return null;

  // The rescued number must be valid for the typed prefix to be the explanation.
  if (getNumberType(toResolvedPhoneNumber(reparsed, defaultRegionIndex, null)) === 'UNKNOWN') return null;

  return {
    kind: 'NATIONAL_PREFIX_PRESENT',
    prefix: nationalDigits.slice(0, nationalDigits.length - reparsedDigits.length),
  };
}

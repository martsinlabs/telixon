import { getRegistry } from '@telixon/core/registry';
import {
  getRegionCallingCodeIndex,
  NUMBER_TYPE_BY_TYPE_ID,
  NumberType,
  pickTypeId,
  VERDICT_LENGTH_COUNT,
} from '@telixon/engine';
import { resolveExactMatchedTypeIdMask } from '../../number-resolver/utils/resolve-exact-matched-types';
import { ResolvedPhoneNumber } from '../models';

// libphonenumber getNumberTypeHelper over ONE region's metadata: the number's type under that
// region's patterns, or null (UNKNOWN). Returns null when the region's calling code does not match
// the number's, mirroring isValidNumberForRegion's region-code guard.
export function numberTypeForRegion(
  resolved: ResolvedPhoneNumber,
  regionIndex: number,
): Exclude<NumberType, 'UNKNOWN'> | null {
  const { segment, endState, nationalDigits, callingCodeIndex, regionFilter, numberTypeFilter } = resolved;
  const registry = getRegistry();

  if (segment === null || callingCodeIndex !== getRegionCallingCodeIndex(registry.metadata, regionIndex)) {
    return null;
  }
  if (regionFilter !== null && regionFilter[regionIndex] === 0) return null;

  const length: number = nationalDigits.length;
  if (length === 0 || length >= VERDICT_LENGTH_COUNT) return null;

  const matchedTypeIdMask: number = resolveExactMatchedTypeIdMask(
    segment,
    endState,
    length,
    regionIndex,
    numberTypeFilter,
  );
  if (matchedTypeIdMask === 0) return null;

  // One type from the matched set, in libphonenumber getNumberTypeHelper priority order.
  const numberType: NumberType = NUMBER_TYPE_BY_TYPE_ID[pickTypeId(matchedTypeIdMask)]!;
  return numberType === 'UNKNOWN' ? null : numberType;
}

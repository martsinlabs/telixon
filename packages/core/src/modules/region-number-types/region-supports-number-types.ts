import { getRegistry } from '@telixon/core/registry';
import { requireRegion } from '@telixon/core/utils/require-region';
import {
  findRegionIndex,
  getRegionTypeIdMask,
  NumberType,
  RegionCode,
  TYPE_ID_MASK_BY_NUMBER_TYPE,
} from '@telixon/engine';

/**
 * Whether `region` supports at least one of `types`. `FIXED_LINE_OR_MOBILE` matches either side;
 * `UNKNOWN` and an empty list match nothing. Throws {@link CallingCodeNotInstalledError} when `region` is not installed.
 *
 * @example regionSupportsNumberTypes('US', ['MOBILE']); // true
 */
export function regionSupportsNumberTypes(region: RegionCode, types: readonly NumberType[]): boolean {
  if (types.length === 0) return false;

  const registry = getRegistry();
  const regionIndex: number = findRegionIndex(registry.metadata, region);
  if (regionIndex === -1) return false;
  requireRegion(regionIndex);

  // A name outside the vocabulary asks for nothing, like UNKNOWN.
  let askedTypeIdMask = 0;
  for (const type of types) askedTypeIdMask |= TYPE_ID_MASK_BY_NUMBER_TYPE[type] ?? 0;

  return (getRegionTypeIdMask(registry.metadata, regionIndex) & askedTypeIdMask) !== 0;
}

import { BinaryFilter, NumberTypeFilter } from '@telixon/core/models';
import { getRegistry } from '@telixon/core/registry';
import { getRegionPossibleLengthMask, getRegionTypesPossibleLengthMask } from '@telixon/engine';

// libphonenumber testNumberLength reads general-desc lengths; the union over the admitted concrete types applies only under a number-type filter (Telixon extension).
export function getAllowedLengthMask(
  regionIndex: number,
  regionFilter: BinaryFilter | null,
  numberTypeFilter: NumberTypeFilter | null,
): number {
  if (regionIndex < 0) return 0;
  if (regionFilter !== null && regionFilter[regionIndex] === 0) return 0;

  const { metadata } = getRegistry();

  if (numberTypeFilter === null) return getRegionPossibleLengthMask(metadata, regionIndex);
  // The engine's per-type masks already carry the general-desc length inheritance.
  return getRegionTypesPossibleLengthMask(metadata, regionIndex, numberTypeFilter);
}

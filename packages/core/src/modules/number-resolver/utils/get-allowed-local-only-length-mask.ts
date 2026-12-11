import { BinaryFilter, NumberTypeFilter } from '@telixon/core/models';
import { getRegistry } from '@telixon/core/registry';
import { getRegionPossibleLocalOnlyLengthMask, getRegionTypesPossibleLocalOnlyLengthMask } from '@telixon/engine';

// libphonenumber testNumberLength reads general-desc local-only lengths; the union over the admitted concrete types applies only under a number-type filter (Telixon extension).
export function getAllowedLocalOnlyLengthMask(
  regionIndex: number,
  regionFilter: BinaryFilter | null,
  numberTypeFilter: NumberTypeFilter | null,
): number {
  if (regionIndex < 0) return 0;
  if (regionFilter !== null && regionFilter[regionIndex] === 0) return 0;

  const { metadata } = getRegistry();

  if (numberTypeFilter === null) return getRegionPossibleLocalOnlyLengthMask(metadata, regionIndex);
  return getRegionTypesPossibleLocalOnlyLengthMask(metadata, regionIndex, numberTypeFilter);
}

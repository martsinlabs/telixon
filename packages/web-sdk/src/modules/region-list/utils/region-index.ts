import type { RegionCode } from '@telixon/core';
import { REGION_CODES } from '@telixon/core';

// The base set lists its options in REGION_CODES order, position for position.
const REGION_INDEX_BY_CODE: ReadonlyMap<RegionCode, number> = new Map(
  REGION_CODES.map((region, index): [RegionCode, number] => [region, index]),
);

export function getRegionIndex(region: RegionCode): number | undefined {
  return REGION_INDEX_BY_CODE.get(region);
}

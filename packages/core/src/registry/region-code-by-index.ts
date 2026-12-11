import { REGION_CODES as ENGINE_REGION_CODES, NON_GEOGRAPHICAL_REGION_CODE, RegionCode } from '@telixon/engine';

type EngineRegionCode = (typeof ENGINE_REGION_CODES)[number];

// Google names the region of a calling code no country owns 001. The core has no such region and reports a number under one of those codes with no region.
function toRegionCode(code: EngineRegionCode): RegionCode | null {
  return code === NON_GEOGRAPHICAL_REGION_CODE ? null : code;
}

// The region code at every engine region index, null at the rows of the non-geographical calling codes.
export const REGION_CODE_BY_INDEX: readonly (RegionCode | null)[] = ENGINE_REGION_CODES.map(toRegionCode);

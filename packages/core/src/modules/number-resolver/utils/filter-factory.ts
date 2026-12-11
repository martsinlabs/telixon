import { BinaryFilter, NumberTypeFilter } from '@telixon/core/models';
import { getRegistry } from '@telixon/core/registry';
import { Registry } from '@telixon/core/registry/models';
import { findRegionIndex, NumberType, RegionCode, TYPE_ID_MASK_BY_NUMBER_TYPE } from '@telixon/engine';

export function createRegionFilter(regionIds: readonly RegionCode[]): BinaryFilter {
  const registry: Registry = getRegistry();

  const filter: BinaryFilter = new Uint8Array(registry.regionIds.length);

  for (const regionId of regionIds) {
    const regionIndex: number = findRegionIndex(registry.metadata, regionId);

    if (regionIndex !== -1) {
      filter[regionIndex] = 1;
    }
  }

  return filter;
}

// FIXED_LINE_OR_MOBILE admits both of its types; UNKNOWN and a name outside the vocabulary admit nothing.
export function createNumberTypeFilter(numberTypes: readonly NumberType[]): NumberTypeFilter {
  let filter: NumberTypeFilter = 0;

  for (const type of numberTypes) {
    filter |= TYPE_ID_MASK_BY_NUMBER_TYPE[type] ?? 0;
  }

  return filter;
}

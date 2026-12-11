import { getRegistry } from '@telixon/core/registry';
import type { Metadata, NumberType, RegionCode } from '@telixon/engine';
import {
  findRegionIndex,
  findRegionTypePosition,
  getNumberTypeCount,
  getNumberTypeName,
  getRegionTypeExample,
} from '@telixon/engine';

// The directory names every type id, the general description among them.
function findTypeId(metadata: Metadata, type: NumberType): number {
  const count: number = getNumberTypeCount(metadata);
  for (let typeId = 0; typeId < count; typeId++) {
    if (getNumberTypeName(metadata, typeId) === type) return typeId;
  }
  return -1;
}

/** Returns the engine-emitted example number for `(region, type)`. Throws when the tuple is unknown. */
export function getExampleNumber(region: RegionCode, type: NumberType): string {
  const registry = getRegistry();

  const regionIndex: number = findRegionIndex(registry.metadata, region);
  if (regionIndex === -1) {
    throw new Error(`getExampleNumber: unknown region "${region}"`);
  }

  const typeId: number = findTypeId(registry.metadata, type);
  if (typeId === -1) {
    throw new Error(`getExampleNumber: unknown number type "${type}"`);
  }

  const typePosition: number = findRegionTypePosition(registry.metadata, regionIndex, typeId);
  const example: string | undefined =
    typePosition === -1 ? undefined : getRegionTypeExample(registry.metadata, regionIndex, typePosition);
  if (example === undefined) {
    throw new Error(`getExampleNumber: no example number for region="${region}" type="${type}"`);
  }

  return example;
}

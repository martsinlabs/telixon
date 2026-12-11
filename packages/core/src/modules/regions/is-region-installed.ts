import { getRegistry } from '@telixon/core/registry';
import { findRegionIndex, getRegionCallingCodeIndex, RegionCode } from '@telixon/engine';

/**
 * Whether numbers of `region` can be read: its calling code was installed, with this region or
 * another of the same code. `false` for a region the engine does not know.
 *
 * @example isRegionInstalled('CA'); // true after installRegions(US)
 */
export function isRegionInstalled(region: RegionCode): boolean {
  const registry = getRegistry();
  const regionIndex: number = findRegionIndex(registry.metadata, region);
  if (regionIndex === -1) return false;
  return registry.isCallingCodeInstalled(getRegionCallingCodeIndex(registry.metadata, regionIndex));
}

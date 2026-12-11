import { getRegionCallingCodeIndex } from '@telixon/engine';
import { getRegistry } from '../registry';

// Whether the region's calling code is installed, by region index. An index of -1 names no region and answers false.
export function isRegionIndexInstalled(regionIndex: number): boolean {
  if (regionIndex === -1) return false;
  const registry = getRegistry();
  return registry.isCallingCodeInstalled(getRegionCallingCodeIndex(registry.metadata, regionIndex));
}

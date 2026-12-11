import { getRegionCallingCodeIndex } from '@telixon/engine';
import { getRegistry } from '../registry';
import { createCallingCodeNotInstalledError } from './create-calling-code-not-installed-error';

// Gate for a query that is about to read a region's metadata or walk its segment: the region's calling code must be installed. An index of -1 names no region and passes.
export function requireRegion(regionIndex: number): void {
  if (regionIndex === -1) return;
  const registry = getRegistry();
  const callingCodeIndex: number = getRegionCallingCodeIndex(registry.metadata, regionIndex);
  if (registry.isCallingCodeInstalled(callingCodeIndex)) return;
  throw createCallingCodeNotInstalledError(callingCodeIndex, regionIndex);
}

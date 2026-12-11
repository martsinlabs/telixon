import { getRegistry } from '@telixon/core/registry';
import { getPrefixMainRegion, NO_REGION } from '@telixon/engine';

// Calling code's main region (libphonenumber checks possible lengths against it); the default region for national-only input, and for a prefix state with no region under it.
export function resolvePrimaryRegionIndex(callingCodeState: number, defaultRegionIndex: number): number {
  if (callingCodeState === -1) return defaultRegionIndex;
  const mainRegionIndex: number = getPrefixMainRegion(getRegistry().prefix, callingCodeState);
  return mainRegionIndex === NO_REGION ? defaultRegionIndex : mainRegionIndex;
}

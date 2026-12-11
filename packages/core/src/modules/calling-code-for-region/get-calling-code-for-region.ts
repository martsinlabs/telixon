import { getRegistry } from '@telixon/core/registry';
import { findRegionIndex, getCallingCodeDigits, getRegionCallingCodeIndex, RegionCode } from '@telixon/engine';

/**
 * The country calling code for `region`, without the `+`, or `'0'` for a region the engine does not
 * know. Mirrors libphonenumber's getCountryCodeForRegion.
 *
 * @example getCallingCodeForRegion('US'); // '1'
 */
export function getCallingCodeForRegion(region: RegionCode): string {
  const registry = getRegistry();
  const regionIndex: number = findRegionIndex(registry.metadata, region);
  if (regionIndex === -1) return '0';
  const { metadata } = registry;
  return getCallingCodeDigits(metadata, getRegionCallingCodeIndex(metadata, regionIndex));
}

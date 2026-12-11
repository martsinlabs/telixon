import { getRegistry } from '@telixon/core/registry';
import { findRegionIndex, getRegionCallingCodeIndex, RegionCode } from '@telixon/engine';

/**
 * Resolves once `region` is installed, at once when it already is. Loads nothing itself; the
 * application installs regions through {@link installRegions} or the `all` entries. Rejects with a
 * `RangeError` for a region the engine does not know.
 *
 * @example
 * await whenRegionInstalled('GB');
 * parsePhoneNumber('+44 20 7946 0958').isValid();
 */
export function whenRegionInstalled(region: RegionCode): Promise<void> {
  const registry = getRegistry();
  const regionIndex: number = findRegionIndex(registry.metadata, region);
  if (regionIndex === -1) return Promise.reject(new RangeError(`Unknown region code "${region}"`));
  return registry.whenCallingCodeInstalled(getRegionCallingCodeIndex(registry.metadata, regionIndex));
}

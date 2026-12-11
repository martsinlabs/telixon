import { getRegistry } from '@telixon/core/registry';
import { PackedRegion } from './models';

/**
 * Installs the given regions so their numbers can be read. Synchronous. A region module carries its
 * whole calling code, so `installRegions(US)` installs every region of +1. A region already installed
 * changes nothing, which makes the call repeatable from any chunk, in any order.
 *
 * @example
 * import { installRegions } from '@telixon/core';
 * import US from '@telixon/core/regions/US';
 *
 * installRegions(US);
 */
export function installRegions(...regions: readonly PackedRegion[]): void {
  if (regions.length === 0) return;
  getRegistry().installCallingCodes(regions);
}

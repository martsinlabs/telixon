import allCallingCodes from '@telixon/engine/data/all-calling-codes.js';
import { getRegistry } from './registry';

// This entry carries every calling code inside the bundle through the static import above; the root entry stays free of the tables for applications installing regions one at a time.

/**
 * Installs every region from the module this entry carries. Synchronous and repeatable.
 *
 * @example
 * import { installAllRegions } from '@telixon/core/all';
 *
 * installAllRegions();
 */
export function installAllRegions(): void {
  getRegistry().installAllCallingCodes(allCallingCodes);
}

import nonGeographical from '@telixon/engine/data/non-geographical.js';
import { getRegistry } from './registry';

// This entry carries the nine non-geographical calling codes through the static import above, which keeps the root entry and every region module free of them.

/**
 * Installs the nine non-geographical calling codes, +800 and +888 among them, which no region owns
 * and no region module carries. A number under one of them reports `null` from `getRegion` and the
 * code from `getCallingCode`. Synchronous and repeatable.
 *
 * @example
 * import { installNonGeographicalCallingCodes } from '@telixon/core/non-geographical';
 *
 * installNonGeographicalCallingCodes();
 */
export function installNonGeographicalCallingCodes(): void {
  getRegistry().installCallingCodes(nonGeographical);
}

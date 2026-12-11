import { PackedAllCallingCodes } from '@telixon/engine';
import { getRegistry } from './registry';
import { retryAsync } from './utils/retry-async';

// A chunk import can fail on a flaky network, which a few retries cover; a fetch the browser cached as failed stays failed and surfaces through the returned promise.
const IMPORT_ATTEMPTS = 3;
const IMPORT_RETRY_BASE_DELAY_MS = 200;

// The one dynamic import of the tables, written here so a host bundler code-splits them into a chunk of their own.
function importAllCallingCodes(): Promise<{ readonly default: PackedAllCallingCodes }> {
  return import('@telixon/engine/data/all-calling-codes.js');
}

// One load in flight per copy of this module; a failed load clears so the next call tries again.
let loading: Promise<void> | undefined;

/**
 * Fetches every region as a chunk of its own, then installs them. Repeatable: calls made while the
 * chunk is in flight share one load, and calls after it resolve at once.
 *
 * @example
 * import { loadAndInstallAllRegions } from '@telixon/core/all-lazy';
 *
 * await loadAndInstallAllRegions();
 */
export function loadAndInstallAllRegions(): Promise<void> {
  if (loading === undefined) {
    loading = retryAsync(importAllCallingCodes, IMPORT_ATTEMPTS, IMPORT_RETRY_BASE_DELAY_MS).then(
      (module) => {
        getRegistry().installAllCallingCodes(module.default);
      },
      (error: unknown) => {
        loading = undefined;
        throw error;
      },
    );
  }
  return loading;
}

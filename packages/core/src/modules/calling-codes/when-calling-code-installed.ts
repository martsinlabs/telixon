import { getRegistry } from '@telixon/core/registry';
import { resolveCallingCodeIndex } from './utils/resolve-calling-code-index';

/**
 * Resolves once calling code `callingCode` is installed, at once when it already is. Loads nothing
 * itself. The application installs through {@link installRegions}, the non-geographical entry or the
 * `all` entries. Rejects with a `RangeError` for a code the engine does not know.
 *
 * @example
 * await whenCallingCodeInstalled(state.pendingCallingCode);
 * controller.getPhoneNumber().isValid();
 */
export function whenCallingCodeInstalled(callingCode: string): Promise<void> {
  const callingCodeIndex: number = resolveCallingCodeIndex(callingCode);
  if (callingCodeIndex === -1) return Promise.reject(new RangeError(`Unknown calling code "${callingCode}"`));
  return getRegistry().whenCallingCodeInstalled(callingCodeIndex);
}

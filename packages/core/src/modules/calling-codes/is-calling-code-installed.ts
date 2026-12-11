import { getRegistry } from '@telixon/core/registry';
import { resolveCallingCodeIndex } from './utils/resolve-calling-code-index';

/**
 * Whether numbers of calling code `callingCode` can be read: its module was installed, through a
 * region of it or the non-geographical entry. Takes the digits without the `+`, as
 * `getCallingCode()` returns them. `false` for a code the engine does not know.
 *
 * @example isCallingCodeInstalled('1'); // true after installRegions(US)
 */
export function isCallingCodeInstalled(callingCode: string): boolean {
  const callingCodeIndex: number = resolveCallingCodeIndex(callingCode);
  if (callingCodeIndex === -1) return false;
  return getRegistry().isCallingCodeInstalled(callingCodeIndex);
}

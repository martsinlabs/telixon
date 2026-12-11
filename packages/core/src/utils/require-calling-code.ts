import { getCallingCodePrefixState, getPrefixMainRegion } from '@telixon/engine';
import { getRegistry } from '../registry';
import { createCallingCodeNotInstalledError } from './create-calling-code-not-installed-error';

// Gate for a read of a calling code's data: the code must be installed. The error names the code's main region, the one a query of the code would have reached.
export function requireCallingCode(callingCodeIndex: number): void {
  const registry = getRegistry();
  if (registry.isCallingCodeInstalled(callingCodeIndex)) return;
  const { prefix } = registry;
  throw createCallingCodeNotInstalledError(
    callingCodeIndex,
    getPrefixMainRegion(prefix, getCallingCodePrefixState(prefix, callingCodeIndex)),
  );
}

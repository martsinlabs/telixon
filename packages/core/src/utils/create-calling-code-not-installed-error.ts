import { getCallingCodeDigits } from '@telixon/engine';
import { CallingCodeNotInstalledError } from '../errors';
import { getRegistry } from '../registry';

// The error for a calling code not installed, naming the region at regionIndex, the one the caller needed or the code's main region. A non-geographical calling code names none.
export function createCallingCodeNotInstalledError(
  callingCodeIndex: number,
  regionIndex: number,
): CallingCodeNotInstalledError {
  const registry = getRegistry();
  return new CallingCodeNotInstalledError(
    getCallingCodeDigits(registry.metadata, callingCodeIndex),
    registry.regionIds[regionIndex] ?? null,
    registry.anyCallingCodeInstalled,
  );
}

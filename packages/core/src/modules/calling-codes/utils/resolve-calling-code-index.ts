import { getRegistry } from '@telixon/core/registry';
import { findCallingCodeIndex } from '@telixon/engine';

const CALLING_CODE_DIGITS = /^\d{1,3}$/;

// The index of a calling code written as digits without the plus, or -1 for anything the engine does not know.
export function resolveCallingCodeIndex(callingCode: string): number {
  if (!CALLING_CODE_DIGITS.test(callingCode)) return -1;
  return findCallingCodeIndex(getRegistry().metadata, Number(callingCode));
}

import { getRegistry } from '@telixon/core/registry';
import { getCallingCodeDigits, RegionCode } from '@telixon/engine';
import { NumberResolverSnapshot } from '../../../number-resolver/models';
import { NationalControllerState } from '../models';

// The state of a field waiting for a calling code the application has not installed: the typed digits as they are, the caret where it was, the field's own region, and the code to install named as pending. A state set from a whole text keeps it to read again once the code arrives; every later edit resolves afresh.
export function resolvePendingNationalControllerState(
  snapshot: NumberResolverSnapshot,
  regionIndex: number,
  pendingCallingCodeIndex: number,
  typedDigits: string,
  typedCaretIndex: number,
  pendingText: string | null,
): NationalControllerState {
  const { metadata, regionIds } = getRegistry();
  const region: RegionCode | null = regionIds[regionIndex] ?? null;
  const pendingCallingCode: string = getCallingCodeDigits(metadata, pendingCallingCodeIndex);
  const caretIndex: number = Math.max(0, Math.min(typedCaretIndex, typedDigits.length));
  return {
    value: typedDigits,
    region,
    pendingCallingCode,
    selectionStart: caretIndex,
    selectionEnd: caretIndex,
    snapshot,
    profileRef: null,
    formatIndex: null,
    nationalPrefixPresent: false,
    plusErased: false,
    pendingText,
    rawDigits: typedDigits,
    rawCaretIndex: caretIndex,
    alignment: null,
  };
}

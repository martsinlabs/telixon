import type { PhoneInput, PhoneInputState } from '@telixon/web-sdk';
import type { FieldHandle, FieldReadout } from '../../models';

/** The readout of a web-sdk phone input, the shape the Web SDK, the web components, and Angular all run on. */
export function readPhoneInput(phone: PhoneInput): FieldReadout {
  const state: PhoneInputState = phone.getState();
  return {
    value: state.value,
    selectionStart: state.selectionStart,
    selectionEnd: state.selectionEnd,
    region: state.region,
    pendingCallingCode: state.pendingCallingCode,
    number: state.pendingCallingCode === null ? phone.getPhoneNumber() : null,
  };
}

/** The history half of a handle over a web-sdk phone input. */
export function phoneInputHistory(phone: PhoneInput): Pick<FieldHandle, 'canUndo' | 'canRedo' | 'undo' | 'redo'> {
  return {
    canUndo: (): boolean => phone.canUndo(),
    canRedo: (): boolean => phone.canRedo(),
    undo: (): void => phone.undo(),
    redo: (): void => phone.redo(),
  };
}

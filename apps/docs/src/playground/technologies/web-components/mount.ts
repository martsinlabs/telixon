import { TelixonPhoneFieldElement, defineTelixonElements } from '@telixon/web-components';
import type { PhoneInput } from '@telixon/web-sdk';
import type { FieldHandle, FieldReadout, PlaygroundConfig } from '../../models';
import { mountMarkup, readPhoneInput, requireElement } from '../shared';
import { webComponentsMarkup, webComponentsStyles } from './files';

/** The readout of a field whose widget has not come to life. */
const EMPTY_READOUT: FieldReadout = Object.freeze({
  value: '',
  selectionStart: 0,
  selectionEnd: 0,
  region: null,
  pendingCallingCode: null,
  number: null,
  formValue: null,
});

/** Runs the Web Components field the way `main.ts` of its tab does, on the markup and the stylesheet it shows. */
export function mountWebComponentsField(container: HTMLElement, config: PlaygroundConfig): Promise<FieldHandle> {
  defineTelixonElements();
  const unmount: () => void = mountMarkup(container, webComponentsMarkup(config), webComponentsStyles(config));
  const field: TelixonPhoneFieldElement = requireElement(container, 'telixon-phone-field', TelixonPhoneFieldElement);

  const handle: FieldHandle = {
    subscribe: (listener: () => void): (() => void) => {
      const onState = (): void => listener();
      field.addEventListener('telixon-state', onState);
      field.addEventListener('telixon-change', onState);
      return (): void => {
        field.removeEventListener('telixon-state', onState);
        field.removeEventListener('telixon-change', onState);
      };
    },
    readout: (): FieldReadout => {
      const phone: PhoneInput | null = field.phone;
      return phone === null ? EMPTY_READOUT : { ...readPhoneInput(phone), formValue: field.value };
    },
    canUndo: (): boolean => field.phone?.canUndo() ?? false,
    canRedo: (): boolean => field.phone?.canRedo() ?? false,
    undo: (): void => field.phone?.undo(),
    redo: (): void => field.phone?.redo(),
    destroy: unmount,
  };
  return Promise.resolve(handle);
}

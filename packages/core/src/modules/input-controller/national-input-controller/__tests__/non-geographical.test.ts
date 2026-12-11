import { describe, expect, it } from 'vitest';
import { createNationalInputController } from '..';
import { InputController, InputState } from '../../models';

// Google's example number under the toll-free code 800, dialed from a US field through its IDD prefix.
const DIALED_TOLL_FREE = '011 800 1234 5678';
const TOLL_FREE_E164 = '+80012345678';

function typeInto(controller: InputController, input: string): InputState {
  let state: InputState = controller.currentState;
  for (const character of input) {
    state = controller.insert(state.value, character, state.selectionStart, state.selectionEnd);
  }
  return state;
}

describe('NationalInputController: non-geographical calling codes', () => {
  it('reads a non-geographical number dialed through the IDD prefix and keeps the field on its region', () => {
    const controller = createNationalInputController({ defaultRegion: 'US' });

    const state = typeInto(controller, '01180012345678');
    expect(state.region).toBe('US');
    expect(state.pendingCallingCode).toBeNull();

    const phoneNumber = controller.getPhoneNumber();
    expect(phoneNumber.isValid()).toBe(true);
    expect(phoneNumber.getNumberType()).toBe('TOLL_FREE');
    expect(phoneNumber.getRegion()).toBeNull();
    expect(phoneNumber.getCallingCode()).toBe('800');
    expect(phoneNumber.formatE164()).toBe(TOLL_FREE_E164);

    expect(controller.setValue(DIALED_TOLL_FREE).region).toBe('US');
    expect(controller.getPhoneNumber().formatE164()).toBe(TOLL_FREE_E164);
  });

  it('admits the dialed number by its type under a number-type filter', () => {
    const controller = createNationalInputController({ defaultRegion: 'US' });

    controller.setNumberTypeFilter(['TOLL_FREE']);
    controller.setValue(DIALED_TOLL_FREE);
    expect(controller.getPhoneNumber().isValid()).toBe(true);
    expect(controller.getPhoneNumber().getNumberType()).toBe('TOLL_FREE');

    controller.setNumberTypeFilter(['MOBILE']);
    controller.setValue(DIALED_TOLL_FREE);
    expect(controller.getPhoneNumber().isValid()).toBe(false);
  });

  it('judges the dialed number against the pinned region of a strict field', () => {
    const controller = createNationalInputController({ defaultRegion: 'US', strict: true });
    controller.setValue(DIALED_TOLL_FREE);

    const phoneNumber = controller.getPhoneNumber();
    expect(phoneNumber.isValid()).toBe(false);
    expect(phoneNumber.getValidationError()).toEqual({ kind: 'PATTERN_MISMATCH' });
  });

  it('reads a pasted non-geographical number literally, as the field dials no number of it', () => {
    const controller = createNationalInputController({ defaultRegion: 'US' });

    const state = controller.setValue('+800 1234 5678');
    expect(state).toMatchObject({ value: '80012345678', region: 'US', pendingCallingCode: null });
    expect(controller.getPhoneNumber().getCallingCode()).toBe('1');
    expect(controller.getPhoneNumber().isValid()).toBe(false);
  });
});

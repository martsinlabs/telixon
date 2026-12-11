import { getExampleNumber } from '@telixon/core/testing';
import { describe, expect, it } from 'vitest';
import { createInternationalInputController } from '..';
import { InputController, InputState } from '../../models';

// Google's example numbers under the toll-free code 800 and the mobile satellite code 881.
const TOLL_FREE_E164 = '+80012345678';
const TOLL_FREE_INTERNATIONAL = '+800 1234 5678';
const MOBILE_INTERNATIONAL = '+881 6 123 45678';
const US_MOBILE_INTERNATIONAL = '+1 ' + getExampleNumber('US', 'MOBILE');

function typeInto(controller: InputController, input: string): InputState {
  let state: InputState = controller.currentState;
  for (const character of input) {
    state = controller.insert(state.value, character, state.selectionStart, state.selectionEnd);
  }
  return state;
}

function valuesWhileTyping(controller: InputController, input: string): string[] {
  const values: string[] = [];
  let state: InputState = controller.currentState;
  for (const character of input) {
    state = controller.insert(state.value, character, state.selectionStart, state.selectionEnd);
    values.push(state.value);
  }
  return values;
}

describe('InternationalInputController: non-geographical calling codes', () => {
  it('formats a typed non-geographical number and reports no region', () => {
    const controller = createInternationalInputController({});

    const state = typeInto(controller, TOLL_FREE_E164);
    expect(state).toMatchObject({ value: '800 1234 5678', region: null, pendingCallingCode: null });

    const phoneNumber = controller.getPhoneNumber();
    expect(phoneNumber.isValid()).toBe(true);
    expect(phoneNumber.getNumberType()).toBe('TOLL_FREE');
    expect(phoneNumber.getRegion()).toBeNull();
    expect(phoneNumber.getCallingCode()).toBe('800');
    expect(phoneNumber.formatE164()).toBe(TOLL_FREE_E164);
  });

  it('groups the digits progressively while the number is typed', () => {
    const controller = createInternationalInputController({});

    expect(valuesWhileTyping(controller, TOLL_FREE_E164)).toEqual([
      '',
      '8',
      '80',
      '800 ',
      '800 1',
      '800 12',
      '800 123',
      '800 1234 ',
      '800 1234 5',
      '800 1234 56',
      '800 1234 567',
      '800 1234 5678',
    ]);
  });

  it('renders the plus the way plusPrefix asks', () => {
    const fixed = createInternationalInputController({ display: { callingCodeInInput: true, plusPrefix: 'fixed' } });
    const erasable = createInternationalInputController({
      display: { callingCodeInInput: true, plusPrefix: 'erasable' },
    });

    expect(typeInto(fixed, TOLL_FREE_E164).value).toBe('+800 1234 5678');
    expect(typeInto(erasable, '80012345678').value).toBe('800 1234 5678');
    expect(erasable.getPhoneNumber().formatE164()).toBe(TOLL_FREE_E164);
  });

  it('replaces the seeded calling code of a field with a pasted non-geographical number', () => {
    const controller = createInternationalInputController({ defaultRegion: 'US' });

    const state = controller.setValue(TOLL_FREE_INTERNATIONAL);
    expect(state).toMatchObject({ value: '800 1234 5678', region: null, pendingCallingCode: null });
    expect(controller.getPhoneNumber().getRegion()).toBeNull();
    expect(controller.getPhoneNumber().isValid()).toBe(true);
  });

  it('admits a non-geographical number by its type under a number-type filter', () => {
    const controller = createInternationalInputController({});

    controller.setNumberTypeFilter(['TOLL_FREE']);
    controller.setValue(TOLL_FREE_INTERNATIONAL);
    expect(controller.getPhoneNumber().isValid()).toBe(true);
    expect(controller.getPhoneNumber().getNumberType()).toBe('TOLL_FREE');
    expect(controller.getPhoneNumber().getRegion()).toBeNull();

    controller.setNumberTypeFilter(['MOBILE']);
    controller.setValue(TOLL_FREE_INTERNATIONAL);
    expect(controller.getPhoneNumber().isValid()).toBe(false);
    expect(controller.getPhoneNumber().getNumberType()).toBe('UNKNOWN');

    controller.setValue(MOBILE_INTERNATIONAL);
    expect(controller.getPhoneNumber().isValid()).toBe(true);
    expect(controller.getPhoneNumber().getNumberType()).toBe('MOBILE');
  });

  it('leaves a non-geographical number outside a region filter, as it belongs to no region', () => {
    const controller = createInternationalInputController({});
    controller.setRegionFilter(['US', 'CA']);

    const state = controller.setValue(TOLL_FREE_INTERNATIONAL);
    expect(state).toMatchObject({ value: '80012345678', region: null, pendingCallingCode: null });
    expect(controller.getPhoneNumber().getCallingCode()).toBeNull();
    expect(controller.getPhoneNumber().isPossibleWithReason()).toBe('INVALID_CALLING_CODE');
  });

  it('reads a pasted non-geographical number literally in a selector field, as no region can take it', () => {
    const controller = createInternationalInputController({
      defaultRegion: 'US',
      display: { callingCodeInInput: false },
    });

    const state = controller.setValue(TOLL_FREE_INTERNATIONAL);
    expect(state).toMatchObject({ value: '80012345678', region: 'US', pendingCallingCode: null });
    expect(controller.getPhoneNumber().getCallingCode()).toBe('1');
    expect(controller.getPhoneNumber().isValid()).toBe(false);
  });

  it('moves the national digits under the calling code of a region set afterwards', () => {
    const controller = createInternationalInputController({});
    controller.setValue(TOLL_FREE_INTERNATIONAL);

    const state = controller.setRegion('US');
    expect(state).toMatchObject({ value: '1 12345678', region: 'US', pendingCallingCode: null });
    expect(controller.getPhoneNumber().getCallingCode()).toBe('1');
  });

  it('restores a non-geographical number through undo', () => {
    const controller = createInternationalInputController({});
    controller.setValue(TOLL_FREE_INTERNATIONAL);
    controller.setValue(US_MOBILE_INTERNATIONAL);

    const state = controller.undo();
    expect(state).toMatchObject({ value: '800 1234 5678', region: null, pendingCallingCode: null });
    expect(controller.getPhoneNumber().formatE164()).toBe(TOLL_FREE_E164);
  });
});

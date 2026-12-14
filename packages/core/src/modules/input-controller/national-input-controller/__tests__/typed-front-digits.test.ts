import { RegionCode } from '@telixon/engine';
import { describe, expect, it } from 'vitest';
import { createNationalInputController } from '..';
import { parsePhoneNumber } from '../../../parse-phone-number';
import { InputController, InputState } from '../../models';

function typeNational(region: RegionCode, digits: string): { controller: InputController; state: InputState } {
  const controller: InputController = createNationalInputController({ defaultRegion: region });
  let state: InputState = controller.currentState;
  for (const character of digits) {
    state = controller.insert(state.value, character, state.selectionStart, state.selectionEnd);
  }
  return { controller, state };
}

// The field's digit characters are the typed digits in order. Google's national format renders
// the number while it writes them all; otherwise the digits group without the prefix and the digits
// the strip took in front stand before them as typed.
describe('national controller: the typed digits in front of the number', () => {
  it.each([
    { region: 'BY', digits: '80291234567', value: '8 029 123-45-67' },
    { region: 'BY', digits: '8291234567', value: '8 29 123-45-67' },
    { region: 'BY', digits: '0291234567', value: '0 29 123-45-67' },
    { region: 'BY', digits: '80800123456', value: '80 800 12 3456' },
    { region: 'BY', digits: '88001234567', value: '8 800 123 4567' },
    { region: 'LT', digits: '861234567', value: '8 612 34567' },
    { region: 'LT', digits: '061234567', value: '(0-612) 34567' },
    { region: 'US', digits: '14155550132', value: '1 (415) 555-0132' },
    { region: 'HU', digits: '0612345678', value: '(06 1) 234 5678' },
    { region: 'BR', digits: '011912345678', value: '0 11 91234-5678' },
    { region: 'BR', digits: '01511912345678', value: '015 11 91234-5678' },
    { region: 'AR', digits: '91123456789', value: '9 11 2345-6789' },
    { region: 'AR', digits: '111523456789', value: '11 15-2345-6789' },
  ] as const)('$region $digits shows $value', ({ region, digits, value }) => {
    const { controller, state } = typeNational(region, digits);

    expect(state.value).toBe(value);
    expect(state.value.replace(/\D/g, '')).toBe(digits);
    expect(controller.getPhoneNumber().formatE164()).toBe(
      parsePhoneNumber(state.value, { defaultRegion: region }).formatE164(),
    );
  });

  it('places the caret after each typed digit while a Belarusian number is typed without the 0 of its area code', () => {
    const controller: InputController = createNationalInputController({ defaultRegion: 'BY' });
    let state: InputState = controller.insert('', '8', 0, 0);
    expect([state.value, state.selectionEnd]).toEqual(['8', 1]);

    state = controller.insert(state.value, '2', state.selectionEnd, state.selectionEnd);
    expect([state.value, state.selectionEnd]).toEqual(['8 2', 3]);

    state = controller.insert(state.value, '9', state.selectionEnd, state.selectionEnd);
    expect([state.value, state.selectionEnd]).toEqual(['8 29 ', 5]);
  });

  it('shows the mobile 9 of an Argentine number from the first keystroke', () => {
    const controller: InputController = createNationalInputController({ defaultRegion: 'AR' });

    const state: InputState = controller.insert('', '9', 0, 0);

    expect(state.value).toBe('9 ');
    expect(state.selectionEnd).toBe(2);
  });
});

describe('national controller: edits on the digits written in front', () => {
  const TYPED = '8291234567';
  const SHOWN = '8 29 123-45-67';

  it('Delete at the start removes the 8', () => {
    const { controller } = typeNational('BY', TYPED);

    const state: InputState = controller.deleteForward(SHOWN, 0, 0);

    expect(state.value).toBe('29 123-45-67');
    expect(state.selectionEnd).toBe(0);
  });

  it('Backspace after the 8 removes it', () => {
    const { controller } = typeNational('BY', TYPED);

    const state: InputState = controller.deleteBackward(SHOWN, 1, 1);

    expect(state.value).toBe('29 123-45-67');
    expect(state.selectionEnd).toBe(0);
  });

  it('a digit typed after the 8 lands after it', () => {
    const { controller } = typeNational('BY', TYPED);

    const state: InputState = controller.insert(SHOWN, '0', 1, 1);

    expect(state.value).toBe(typeNational('BY', '80291234567').state.value);
    expect(state.value).toBe('8 029 123-45-67');
    expect(state.selectionEnd).toBe(3);
  });

  it('Backspace on the separator after the front digits removes the digit before it', () => {
    const { controller } = typeNational('BY', TYPED);

    const state: InputState = controller.deleteBackward(SHOWN, 2, 2);

    expect(state.value).toBe('29 123-45-67');
    expect(state.selectionEnd).toBe(0);
  });

  it('a caret left at the end of the front digits lands past the separator', () => {
    const { controller, state: shown } = typeNational('BY', '80249123456');
    expect(shown.value).toBe('8 024 912-34-56');

    const deleted: InputState = controller.deleteForward(shown.value, 1, 1);
    expect([deleted.value, deleted.selectionEnd]).toEqual(['8 24 912-34-56', 2]);

    const backspaced: InputState = controller.deleteBackward(shown.value, 3, 3);
    expect([backspaced.value, backspaced.selectionEnd]).toEqual(['8 24 912-34-56', 2]);
  });
});

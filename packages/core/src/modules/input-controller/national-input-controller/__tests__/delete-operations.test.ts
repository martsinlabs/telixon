import { describe, expect, it } from 'vitest';
import { createNationalInputController } from '..';
import { InputState } from '../../models';

// AR mobile baseline: raw "0111534343444" (13 digits) formats to "011 15-3434-3444" (16 chars).
const AR_RAW = '0111534343444';
const AR_FORMATTED = '011 15-3434-3444';

describe('NationalInputController.deleteBackward', () => {
  it('is a no-op when caret is at position 0', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    controller.setValue(AR_RAW);

    const state = controller.deleteBackward(AR_FORMATTED, 0, 0);

    expect(state.value).toBe(AR_FORMATTED);
    expect(state.selectionStart).toBe(0);
    expect(state.selectionEnd).toBe(0);
  });

  it('stores the no-op caret in currentState when no digit precedes the caret', () => {
    const controller = createNationalInputController({ defaultRegion: 'US' });
    const seeded = controller.setValue('4155550132');
    expect(seeded.value).toBe('(415) 555-0132');

    // Position 1 sits after "(" with no digit before it: the delete is a no-op.
    controller.deleteBackward(seeded.value, 1, 1);

    // Adapters render from currentState: the stored selection must match the no-op caret.
    const current = controller.currentState;
    expect(current.value).toBe('(415) 555-0132');
    expect(current.selectionStart).toBe(1);
    expect(current.selectionEnd).toBe(1);
  });

  it('deletes the digit before the caret through a formatting char (caret just after "011 ")', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    controller.setValue(AR_RAW);
    // Position 4 is right after "011 ": the separator is transparent, the nearest digit to the left goes.
    const state = controller.deleteBackward(AR_FORMATTED, 4, 4);

    expect(state.value.replace(/\D/g, '')).toBe('011534343444');
    expect(state.selectionStart).toBe(2);
    expect(state.selectionEnd).toBe(2);
  });

  it('removes the last digit and trims trailing formatting (direction backward)', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    controller.setValue(AR_RAW);

    const state = controller.deleteBackward(AR_FORMATTED, AR_FORMATTED.length, AR_FORMATTED.length);

    // 12 digits should re-format to "011 15-3434-344" (no trailing formatter).
    expect(state.value.replace(/\D/g, '')).toBe(AR_RAW.slice(0, -1));
    expect(state.value.endsWith('4')).toBe(true);
    expect(state.selectionStart).toBe(state.value.length);
  });

  it('deletes a selection range and reformats from the remaining digits', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    controller.setValue(AR_RAW);
    // Delete the slice "15-3434" (positions 4..11), 6 digits removed.
    const state = controller.deleteBackward(AR_FORMATTED, 4, 11);

    expect(state.value.replace(/\D/g, '')).toBe('0113444');
  });
});

describe('NationalInputController.deleteForward', () => {
  it('deletes the next digit through a formatting char (caret on the space at index 3)', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    controller.setValue(AR_RAW);
    const state = controller.deleteForward(AR_FORMATTED, 3, 3);

    expect(state.value.replace(/\D/g, '')).toBe('011534343444');
    expect(state.selectionStart).toBe(3);
    expect(state.selectionEnd).toBe(3);
  });

  it('is a no-op when caret is at the end of the value', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    const seeded = controller.setValue(AR_RAW);
    const state = controller.deleteForward(seeded.value, seeded.value.length, seeded.value.length);

    expect(state.value).toBe(AR_FORMATTED);
    expect(state.selectionStart).toBe(AR_FORMATTED.length);
  });

  it('removes the first digit when caret is at position 0', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    controller.setValue(AR_RAW);
    const state = controller.deleteForward(AR_FORMATTED, 0, 0);

    // First digit '0' removed; without the trunk prefix AR may re-format differently, so the contract is just "the leading 0 is gone".
    expect(state.value.replace(/\D/g, '')).toBe(AR_RAW.slice(1));
  });

  it('deletes a selection range and reformats from the remaining digits', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    controller.setValue(AR_RAW);
    const state = controller.deleteForward(AR_FORMATTED, 4, 11);

    expect(state.value.replace(/\D/g, '')).toBe('0113444');
  });
});

describe('NationalInputController at the literal 15 of an Argentine mobile number', () => {
  // The mask writes the mobile 15 as a literal in front of the subscriber digits and hides the canonical 9 behind it.
  const AR_MOBILE_RAW = '0111523456789';

  function backspaceAtEnd(controller: ReturnType<typeof createNationalInputController>, times: number): InputState {
    let state: InputState = controller.currentState;
    for (let press = 0; press < times; press++) {
      state = controller.deleteBackward(state.value, state.selectionEnd, state.selectionEnd);
    }
    return state;
  }

  it('keeps the typed 15 when the digit after it goes', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    expect(controller.setValue(AR_MOBILE_RAW).value).toBe('011 15-2345-6789');
    expect(backspaceAtEnd(controller, 7).value).toBe('011 15-2');

    const state = backspaceAtEnd(controller, 1);

    expect(state.value).toBe('011 15');
    expect(state.selectionEnd).toBe(6);
    expect(backspaceAtEnd(controller, 1).value).toBe('011 1');
    expect(backspaceAtEnd(controller, 1).value).toBe('011');
  });

  it('continues from the digits shown after the deletion', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    controller.setValue(AR_MOBILE_RAW);
    const trimmed = backspaceAtEnd(controller, 8);
    expect(trimmed.value).toBe('011 15');

    const state = controller.insert(trimmed.value, '1', trimmed.selectionEnd, trimmed.selectionEnd);

    expect(state.value).toBe('011 15-1');
    expect(state.selectionEnd).toBe(8);
  });
});

describe('NationalInputController with the mobile 9 typed in Argentina', () => {
  // The national format hides the 9 behind its literal 15, so the digits take the international grouping of the format and every typed digit stays in the field.
  it('groups the digits as the international format does', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });

    const state = controller.setValue('91123456789');

    expect(state.value).toBe('9 11 2345-6789');
    expect(controller.getPhoneNumber().formatE164()).toBe('+5491123456789');
  });

  it('removes the last digit on Backspace', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    const seeded = controller.setValue('91123456789');

    const state = controller.deleteBackward(seeded.value, seeded.value.length, seeded.value.length);

    expect(state.value).toBe('9 11 2345-678');
    expect(state.selectionEnd).toBe(state.value.length);
  });

  it('removes the 9 on Delete at the start', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    const seeded = controller.setValue('911');
    expect(seeded.value.replace(/\D/g, '')).toBe('911');

    const state = controller.deleteForward(seeded.value, 0, 0);

    expect(state.value.replace(/\D/g, '')).toBe('11');
    expect(state.selectionEnd).toBe(0);
  });

  it('replaces a selected area code with the digit typed over it', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    const seeded = controller.setValue('911');

    const state = controller.insert(seeded.value, '7', 2, 4);

    expect(state.value.replace(/\D/g, '')).toBe('97');
  });

  it('leaves the digits alone when the deleted selection holds a separator only', () => {
    const controller = createNationalInputController({ defaultRegion: 'AR' });
    const seeded = controller.setValue('911');

    const state = controller.deleteBackward(seeded.value, 1, 2);

    expect(state.value.replace(/\D/g, '')).toBe('911');
  });
});

import type { RegionCode } from '@telixon/engine';
import { describe, expect, it } from 'vitest';
import { createInternationalInputController } from '..';
import { InputController, InputState } from '../../models';

// Google's example numbers. The GB UAN sits under the +44 code shared with GG, JE and IM, the CA UAN under the +1 code shared with US, the AU fixed line under a code of its own.
const GB_UAN_E164_DIGITS = '443001234567';
const CA_UAN_E164_DIGITS = '13102345';
const AU_FIXED_LINE_E164_DIGITS = '61891001234';

function regionsWhileTyping(controller: InputController, input: string): (RegionCode | null)[] {
  const regions: (RegionCode | null)[] = [];
  let state: InputState = controller.currentState;
  for (const character of input) {
    state = controller.insert(state.value, character, state.selectionStart, state.selectionEnd);
    regions.push(state.region);
  }
  return regions;
}

describe('InternationalInputController: region while typing', () => {
  it('keeps GB through every national digit of +44 300 123 4567', () => {
    const controller = createInternationalInputController({});

    const regions = regionsWhileTyping(controller, GB_UAN_E164_DIGITS);
    expect(regions.slice(2)).toEqual(Array.from({ length: 10 }, () => 'GB'));

    const phoneNumber = controller.getPhoneNumber();
    expect(controller.currentState.value).toBe('44 300 123 4567');
    expect(phoneNumber.isValid()).toBe(true);
    expect(phoneNumber.getNumberType()).toBe('UAN');
    expect(phoneNumber.getRegion()).toBe('GB');
  });

  // CA shows at 310, where its UAN pattern is the only one whose fixed digits end. US shows from the fourth digit, where its own fixed digits end, until the complete number matches the CA pattern.
  it('returns to CA when +1 310 2345 completes', () => {
    const controller = createInternationalInputController({});

    const regions = regionsWhileTyping(controller, CA_UAN_E164_DIGITS);
    expect(regions.slice(1)).toEqual(['US', 'US', 'CA', 'US', 'US', 'US', 'CA']);

    const phoneNumber = controller.getPhoneNumber();
    expect(controller.currentState.value).toBe('1 310-2345');
    expect(phoneNumber.isValid()).toBe(true);
    expect(phoneNumber.getNumberType()).toBe('UAN');
    expect(phoneNumber.getRegion()).toBe('CA');
  });

  it('keeps AU through every national digit of +61 8 9100 1234', () => {
    const controller = createInternationalInputController({});

    const regions = regionsWhileTyping(controller, AU_FIXED_LINE_E164_DIGITS);
    expect(regions.slice(2)).toEqual(Array.from({ length: 9 }, () => 'AU'));

    const phoneNumber = controller.getPhoneNumber();
    expect(controller.currentState.value).toBe('61 8 9100 1234');
    expect(phoneNumber.isValid()).toBe(true);
    expect(phoneNumber.getNumberType()).toBe('FIXED_LINE');
    expect(phoneNumber.getRegion()).toBe('AU');
  });
});

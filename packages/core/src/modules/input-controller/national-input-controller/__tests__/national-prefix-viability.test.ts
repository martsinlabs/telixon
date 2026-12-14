import { RegionCode } from '@telixon/engine';
import { describe, expect, it } from 'vitest';
import { createNationalInputController } from '..';
import { NUMBER_TYPES } from '../../../../number-types';
import { REGION_CODES } from '../../../../region-codes';
import { parsePhoneNumber } from '../../../parse-phone-number';
import { getPlaceholders } from '../../../placeholders';
import { InputController, InputState } from '../../models';

function typeNational(region: RegionCode, digits: string): { controller: InputController; state: InputState } {
  const controller: InputController = createNationalInputController({ defaultRegion: region });
  let state: InputState = controller.currentState;
  for (const character of digits) {
    state = controller.insert(state.value, character, state.selectionStart, state.selectionEnd);
  }
  return { controller, state };
}

function digitsOf(text: string): string {
  return text.replace(/\D/g, '');
}

// The national field strips a national prefix the way parsePhoneNumber does, with libphonenumber's
// viability test read for a number still being typed: the typed digits stay whole while their stripped
// form leads to no number of the region and they themselves still do. In Lithuania, Belarus and Brazil
// the first digit of a toll-free or premium number doubles as an old or alternative national prefix.
describe('national controller: a leading digit the parse keeps stays in the field', () => {
  it.each([
    { region: 'LT', digits: '80012345', value: '800 12 345', e164: '+37080012345' },
    { region: 'BY', digits: '8000000000', value: '800 000 0000', e164: '+3758000000000' },
    { region: 'BR', digits: '9000000000', value: '900 000 0000', e164: '+559000000000' },
  ] as const)('$region $digits shows $value and reads $e164', ({ region, digits, value, e164 }) => {
    const { controller, state } = typeNational(region, digits);

    expect(state.value).toBe(value);
    expect(controller.getPhoneNumber().formatE164()).toBe(e164);
    expect(parsePhoneNumber(digits, { defaultRegion: region }).formatE164()).toBe(e164);
  });

  it('keeps the 8 of a Lithuanian toll-free number at every keystroke', () => {
    const controller: InputController = createNationalInputController({ defaultRegion: 'LT' });
    let state: InputState = controller.currentState;
    const values: string[] = [];
    for (const character of '80012345') {
      state = controller.insert(state.value, character, state.selectionStart, state.selectionEnd);
      values.push(state.value);
    }

    expect(values).toEqual(['8', '80', '800 ', '800 1', '800 12 ', '800 12 3', '800 12 34', '800 12 345']);
  });

  it.each([
    { region: 'LT', digits: '861234567', value: '8 612 34567' },
    { region: 'GB', digits: '07400123456', value: '07400 123456' },
    { region: 'BY', digits: '80291234567', value: '8 029 123-45-67' },
    { region: 'AR', digits: '0111523456789', value: '011 15-2345-6789' },
  ] as const)('$region $digits still strips the prefix the parse strips: $value', ({ region, digits, value }) => {
    const { controller, state } = typeNational(region, digits);

    expect(state.value).toBe(value);
    expect(controller.getPhoneNumber().formatE164()).toBe(
      parsePhoneNumber(digits, { defaultRegion: region }).formatE164(),
    );
  });
});

describe('national controller: getPhoneNumber reads the typed digits, which the field shows', () => {
  // Without the typed 0 in front, the shown text alone would read as 8 plus 10 000 0000.
  it('writes an alternative prefix the national format drops in front of the number', () => {
    const { controller, state } = typeNational('BY', '08100000000');

    expect(state.value).toBe('0 810 000 0000');
    expect(controller.getPhoneNumber().formatE164()).toBe('+3758100000000');
    expect(parsePhoneNumber(state.value, { defaultRegion: 'BY' }).formatE164()).toBe('+3758100000000');
    expect(parsePhoneNumber('08100000000', { defaultRegion: 'BY' }).formatE164()).toBe('+3758100000000');
  });

  it('agrees with parsePhoneNumber of the typed digits and of the shown text for every example number typed with and without its national prefix', () => {
    let compared = 0;
    for (const region of REGION_CODES) {
      for (const type of NUMBER_TYPES) {
        const placeholders = getPlaceholders(region, type);
        if (placeholders === null) continue;
        for (const text of [placeholders.national, placeholders.nationalWithPrefix]) {
          if (text === undefined) continue;
          const digits: string = digitsOf(text);
          const { controller, state } = typeNational(region, digits);
          const e164: string | null = controller.getPhoneNumber().formatE164();

          expect(digitsOf(state.value), `${region} ${digits} shows ${state.value}`).toBe(digits);
          expect(e164, `${region} ${digits}`).toBe(parsePhoneNumber(digits, { defaultRegion: region }).formatE164());
          expect(e164, `${region} ${state.value}`).toBe(
            parsePhoneNumber(state.value, { defaultRegion: region }).formatE164(),
          );
          compared++;
        }
      }
    }
    expect(compared).toBeGreaterThan(1000);
  });
});

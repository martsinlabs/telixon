import { RegionCode } from '@telixon/engine';
import { describe, expect, it } from 'vitest';
import { createNationalInputController } from '..';
import { InputState } from '../../models';

function typeNational(region: RegionCode, digits: string): InputState {
  const controller = createNationalInputController({ defaultRegion: region });
  let state: InputState = controller.currentState;
  for (const character of digits) {
    state = controller.insert(state.value, character, state.selectionStart, state.selectionEnd);
  }
  return state;
}

// Once the national prefix is typed, the digits group only by the formats Google's AsYouTypeFormatter keeps for a
// prefixed number: those whose rule writes the prefix and those declaring it optional. A format that would drop the
// typed prefix from the display never applies, even when the digits satisfy it. Each value is what Google shows.
describe('national controller: a typed national prefix keeps only the formats written with it', () => {
  it.each([
    { region: 'US', digits: '12015550', value: '1 (201) 555-0' },
    { region: 'US', digits: '12015550123', value: '1 (201) 555-0123' },
    { region: 'CA', digits: '13101234', value: '1 310-1234' },
    { region: 'CA', digits: '131012345', value: '1 (310) 123-45' },
    { region: 'VI', digits: '13406421', value: '1 (340) 642-1' },
    { region: 'NL', digits: '0900123', value: '0900 123' },
    { region: 'FR', digits: '0118712', value: '01 18 71 2' },
  ] as const)('$region $digits shows $value', ({ region, digits, value }) => {
    expect(typeNational(region, digits).value).toBe(value);
  });
});

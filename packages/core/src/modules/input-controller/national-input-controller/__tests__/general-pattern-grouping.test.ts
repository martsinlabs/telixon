import { RegionCode } from '@telixon/engine';
import { describe, expect, it } from 'vitest';
import { createNationalInputController } from '..';
import { InputState } from '../../models';

function typeNational(region: RegionCode, digits: string, regionFilter?: readonly RegionCode[]): InputState {
  const controller = createNationalInputController({ defaultRegion: region });
  if (regionFilter) controller.setRegionFilter(regionFilter);
  let state: InputState = controller.currentState;
  for (const character of digits) {
    state = controller.insert(state.value, character, state.selectionStart, state.selectionEnd);
  }
  return state;
}

// While no concrete type accepts the digits and the region's general pattern does, the field groups them by the
// calling code's formats for a full number of the region. The values are Google's AsYouTypeFormatter snapshots.
describe('national controller: digits only the general pattern accepts still group', () => {
  it.each([
    { name: 'AU toll-free prefix', region: 'AU', digits: '18001234', value: '1800 123 4', expectedRegion: 'AU' },
    { name: 'IN premium-rate prefix', region: 'IN', digits: '18611234', value: '1861 123 4', expectedRegion: 'IN' },
    { name: 'IT toll-free prefix', region: 'IT', digits: '80012345', value: '800 123 45', expectedRegion: 'IT' },
    {
      name: 'VI trunk prefix and seven digits',
      region: 'VI',
      digits: '13406421',
      value: '1 (340) 642-1',
      expectedRegion: 'VI',
    },
  ] as const)('$name: $digits -> $value (region $expectedRegion)', ({ region, digits, value, expectedRegion }) => {
    const state = typeNational(region, digits);
    expect(state.value).toBe(value);
    expect(state.region).toBe(expectedRegion);
  });

  it('keeps the filter region when the filter excludes the primary region', () => {
    const state = typeNational('US', '2015550123', ['CA']);

    expect(state.value).toBe('(201) 555-0123');
    expect(state.region).toBe('CA');
  });
});

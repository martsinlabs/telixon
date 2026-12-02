import { describe, expect, it } from 'vitest';
import { fromFormState, toFormState } from '../form-state';

describe('form state', () => {
  it('keeps the text with its region and reads both back', () => {
    expect(fromFormState(toFormState({ region: 'GB', text: '20 7183 8750' }))).toEqual({
      region: 'GB',
      text: '20 7183 8750',
    });
    expect(fromFormState(toFormState({ region: null, text: '+44 20' }))).toEqual({ region: null, text: '+44 20' });
  });

  it('returns null for a state this field never stored', () => {
    expect(fromFormState('+14155550132')).toBeNull();
    expect(fromFormState(null)).toBeNull();
    expect(fromFormState(new FormData())).toBeNull();

    const unknownRegion: FormData = new FormData();
    unknownRegion.set('region', 'XX');
    unknownRegion.set('text', '415');
    expect(fromFormState(unknownRegion)).toEqual({ region: null, text: '415' });
  });
});

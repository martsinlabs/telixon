import { describe, expect, it } from 'vitest';
import { parsePhoneNumber } from '../../../parse-phone-number';

// libphonenumber formats E164 for every parsed number, possible or not, and never writes the extension.
describe('PhoneNumber.formatE164', () => {
  it('writes the calling code and the national digits of a number too short to be possible', () => {
    const number = parsePhoneNumber('+1 415');

    expect(number.isPossibleWithReason()).toBe('TOO_SHORT');
    expect(number.formatE164()).toBe('+1415');
  });

  it('writes the calling code and the national digits of a number too long to be possible', () => {
    const number = parsePhoneNumber('+1 415 555 0132 9');

    expect(number.isPossibleWithReason()).toBe('TOO_LONG');
    expect(number.formatE164()).toBe('+141555501329');
  });

  it('writes a possible number no pattern accepts', () => {
    const number = parsePhoneNumber('+1 1234567890');

    expect(number.isValid()).toBe(false);
    expect(number.formatE164()).toBe('+11234567890');
  });

  it('leaves the extension out', () => {
    expect(parsePhoneNumber('+1 415 555 0132 ext. 22').formatE164()).toBe('+14155550132');
  });

  it('returns null behind a calling code no region uses', () => {
    const number = parsePhoneNumber('+999 1234 567');

    expect(number.getCallingCode()).toBeNull();
    expect(number.formatE164()).toBeNull();
  });
});

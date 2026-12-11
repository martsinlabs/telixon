import { describe, expect, it } from 'vitest';
import { parsePhoneNumber } from '..';

describe('parsePhoneNumber: RFC 3966 parameters', () => {
  it('cuts an isub subaddress and everything after it', () => {
    expect(parsePhoneNumber('tel:+1-201-555-0123;isub=12345').formatE164()).toBe('+12015550123');
    expect(parsePhoneNumber('+1-201-555-0123;isub=12345').getNationalNumber()).toBe('2015550123');
    expect(parsePhoneNumber('tel:+1-201-555-0123;isub=3;ext=22').getExtension()).toBeNull();
  });

  it('keeps an extension written before the subaddress', () => {
    const phoneNumber = parsePhoneNumber('tel:+1-201-555-0123;ext=22;isub=3');

    expect(phoneNumber.getNationalNumber()).toBe('2015550123');
    expect(phoneNumber.getExtension()).toBe('22');
  });

  it('puts a global-number phone-context in front of the number', () => {
    expect(parsePhoneNumber('tel:2015550123;phone-context=+1').formatE164()).toBe('+12015550123');
    expect(parsePhoneNumber('tel:555-0123;phone-context=+1-201').formatE164()).toBe('+12015550123');
    expect(parsePhoneNumber('2015550123;phone-context=+44', { defaultRegion: 'US' }).getCallingCode()).toBe('44');
  });

  it('reads an extension written before the phone-context and drops parameters after it', () => {
    expect(parsePhoneNumber('tel:2015550123;ext=22;phone-context=+1').getExtension()).toBe('22');
    expect(parsePhoneNumber('tel:2015550123;phone-context=+1;ext=22').getExtension()).toBeNull();
  });

  it('reads nothing from a domain phone-context', () => {
    const phoneNumber = parsePhoneNumber('tel:(201)555-0123;phone-context=example.com', { defaultRegion: 'US' });

    expect(phoneNumber.formatE164()).toBe('+12015550123');
  });

  it('reads no number from an empty or malformed phone-context', () => {
    for (const input of [
      'tel:2015550123;phone-context=',
      'tel:2015550123;phone-context=+',
      'tel:2015550123;phone-context=1',
    ]) {
      const phoneNumber = parsePhoneNumber(input);

      expect(phoneNumber.isPossible()).toBe(false);
      expect(phoneNumber.getValidationError()).toEqual({ kind: 'EMPTY' });
    }
  });

  it('matches two spellings of one number through the parameters', async () => {
    const { matchPhoneNumbers } = await import('../../match-phone-numbers');

    expect(matchPhoneNumbers('tel:2015550123;phone-context=+1', '+1 201 555 0123')).toBe('EXACT_MATCH');
    expect(matchPhoneNumbers('tel:+1-201-555-0123;isub=9', '+12015550123')).toBe('EXACT_MATCH');
  });
});

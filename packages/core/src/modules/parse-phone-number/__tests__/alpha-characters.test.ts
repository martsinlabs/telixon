import { describe, expect, it } from 'vitest';
import { parsePhoneNumber } from '..';

describe('parsePhoneNumber: letters', () => {
  it('reads three or more letters as keypad digits', () => {
    expect(parsePhoneNumber('+1 800 FLOWERS').formatE164()).toBe('+18003569377');
    expect(parsePhoneNumber('1-800-flowers', { defaultRegion: 'US' }).formatE164()).toBe('+18003569377');
    expect(parsePhoneNumber('+1 (800) 555-TAXI').getNationalNumber()).toBe('8005558294');
  });

  it('leaves fewer than three letters unread', () => {
    expect(parsePhoneNumber('+1 800 5Q5 0123').getNationalNumber()).toBe('800550123');
    expect(parsePhoneNumber('+1 800 555 0123 ab').getNationalNumber()).toBe('8005550123');
  });

  it('reads a trailing word of three letters as three more digits', () => {
    const phoneNumber = parsePhoneNumber('+1 800 555 0123 abc');

    expect(phoneNumber.getNationalNumber()).toBe('8005550123222');
    expect(phoneNumber.isPossibleWithReason()).toBe('TOO_LONG');
  });

  it('leaves letters unread before the third digit', () => {
    expect(parsePhoneNumber('+1 8OO FLOWERS').isValid()).toBe(false);
  });

  it('keeps the extension apart from the letters', () => {
    const phoneNumber = parsePhoneNumber('+1 800 FLOWERS ext. 22');

    expect(phoneNumber.getNationalNumber()).toBe('8003569377');
    expect(phoneNumber.getExtension()).toBe('22');
  });

  it('matches a vanity spelling with its digits', async () => {
    const { matchPhoneNumbers } = await import('../../match-phone-numbers');

    expect(matchPhoneNumbers('+1 800 FLOWERS', '+1 800 356 9377')).toBe('EXACT_MATCH');
  });
});

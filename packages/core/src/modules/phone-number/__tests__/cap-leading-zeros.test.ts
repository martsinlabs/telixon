import { parsePhoneNumber } from '@telixon/core';
import { describe, expect, it } from 'vitest';
import { capLeadingZeros } from '../cap-leading-zeros';

describe('capLeadingZeros', () => {
  it('leaves a number with up to ten leading zeros alone', () => {
    expect(capLeadingZeros('2015550123')).toBe('2015550123');
    expect(capLeadingZeros('0000000000')).toBe('0000000000');
    expect(capLeadingZeros('00000000001')).toBe('00000000001');
  });

  it('keeps ten leading zeros and the digits after them', () => {
    expect(capLeadingZeros('000000000001')).toBe('00000000001');
    expect(capLeadingZeros('00000000000012')).toBe('000000000012');
  });

  it('keeps the last zero of an all-zero number as the number itself', () => {
    expect(capLeadingZeros('00000000000')).toBe('00000000000');
    expect(capLeadingZeros('000000000000')).toBe('00000000000');
    expect(capLeadingZeros('00000000000000')).toBe('00000000000');
  });
});

describe('a parsed number with more than ten leading zeros', () => {
  it('reads the capped national number, as Google does', () => {
    const number = parsePhoneNumber('+55' + '0'.repeat(13));

    expect(number.getNationalNumber()).toBe('00000000000');
    expect(number.isPossibleWithReason()).toBe('IS_POSSIBLE');
    expect(number.formatE164()).toBe('+5500000000000');
    expect(number.formatInternational()).toBe('+55 00000000000');
  });

  it('keeps the digits after the zeros', () => {
    expect(parsePhoneNumber('+37080000000000012').getNationalNumber()).toBe('000000000012');
  });
});

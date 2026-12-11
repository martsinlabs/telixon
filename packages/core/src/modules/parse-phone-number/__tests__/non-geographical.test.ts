import type { NumberType } from '@telixon/engine';
import { describe, expect, it } from 'vitest';
import { parsePhoneNumber } from '../parse-phone-number';

interface NonGeographicalExample {
  readonly callingCode: string;
  readonly type: NumberType;
  readonly e164: string;
  readonly international: string;
  readonly national: string;
  readonly rfc3966: string;
}

// Google's example number for every type under the nine non-geographical calling codes, with the renderings Google gives it.
const EXAMPLES: readonly NonGeographicalExample[] = [
  {
    callingCode: '800',
    type: 'TOLL_FREE',
    e164: '+80012345678',
    international: '+800 1234 5678',
    national: '1234 5678',
    rfc3966: 'tel:+800-1234-5678',
  },
  {
    callingCode: '808',
    type: 'SHARED_COST',
    e164: '+80812345678',
    international: '+808 1234 5678',
    national: '1234 5678',
    rfc3966: 'tel:+808-1234-5678',
  },
  {
    callingCode: '870',
    type: 'MOBILE',
    e164: '+870301234567',
    international: '+870 301 234 567',
    national: '301 234 567',
    rfc3966: 'tel:+870-301-234-567',
  },
  {
    callingCode: '870',
    type: 'VOIP',
    e164: '+870201234567',
    international: '+870 201 234 567',
    national: '201 234 567',
    rfc3966: 'tel:+870-201-234-567',
  },
  {
    callingCode: '878',
    type: 'VOIP',
    e164: '+878101234567890',
    international: '+878 10 12345 67890',
    national: '10 12345 67890',
    rfc3966: 'tel:+878-10-12345-67890',
  },
  {
    callingCode: '881',
    type: 'MOBILE',
    e164: '+881612345678',
    international: '+881 6 123 45678',
    national: '6 123 45678',
    rfc3966: 'tel:+881-6-123-45678',
  },
  {
    callingCode: '882',
    type: 'MOBILE',
    e164: '+8823421234',
    international: '+882 34 21234',
    national: '34 21234',
    rfc3966: 'tel:+882-34-21234',
  },
  {
    callingCode: '882',
    type: 'VOIP',
    e164: '+882390123456789',
    international: '+882 39 01234 56789',
    national: '39 01234 56789',
    rfc3966: 'tel:+882-39-01234-56789',
  },
  {
    callingCode: '882',
    type: 'VOICEMAIL',
    e164: '+88234851234567',
    international: '+882 348 5123 4567',
    national: '348 5123 4567',
    rfc3966: 'tel:+882-348-5123-4567',
  },
  {
    callingCode: '883',
    type: 'VOIP',
    e164: '+883510012345',
    international: '+883 510 012 345',
    national: '510 012 345',
    rfc3966: 'tel:+883-510-012-345',
  },
  {
    callingCode: '888',
    type: 'UAN',
    e164: '+88812345678901',
    international: '+888 123 456 78901',
    national: '123 456 78901',
    rfc3966: 'tel:+888-123-456-78901',
  },
  {
    callingCode: '979',
    type: 'PREMIUM_RATE',
    e164: '+979123456789',
    international: '+979 1 2345 6789',
    national: '1 2345 6789',
    rfc3966: 'tel:+979-1-2345-6789',
  },
];

describe('parsePhoneNumber: non-geographical calling codes', () => {
  it.each(EXAMPLES)('reads $international as a valid $type number under +$callingCode with no region', (example) => {
    const phone = parsePhoneNumber(example.international);

    expect(phone.isValid()).toBe(true);
    expect(phone.isPossibleWithReason()).toBe('IS_POSSIBLE');
    expect(phone.getValidationError()).toBeNull();
    expect(phone.getNumberType()).toBe(example.type);
    expect(phone.getRegion()).toBeNull();
    expect(phone.getCallingCode()).toBe(example.callingCode);
    expect(phone.getNationalNumber()).toBe(example.e164.slice(1 + example.callingCode.length));
    expect(phone.formatE164()).toBe(example.e164);
    expect(phone.formatInternational()).toBe(example.international);
    expect(phone.formatNational()).toBe(example.national);
    expect(phone.formatRfc3966()).toBe(example.rfc3966);
    expect(phone.isValidForRegion('US')).toBe(false);
  });

  it('keeps a non-geographical number out of the default region', () => {
    const phone = parsePhoneNumber('+800 1234 5678', { defaultRegion: 'US' });

    expect(phone.isValid()).toBe(true);
    expect(phone.getRegion()).toBeNull();
    expect(phone.getCallingCode()).toBe('800');
  });

  it('reads a non-geographical number dialed through the IDD prefix of the default region', () => {
    const dialedFromUs = parsePhoneNumber('011 800 1234 5678', { defaultRegion: 'US' });
    const dialedFromGb = parsePhoneNumber('00 800 1234 5678', { defaultRegion: 'GB' });

    expect(dialedFromUs.formatE164()).toBe('+80012345678');
    expect(dialedFromUs.getRegion()).toBeNull();
    expect(dialedFromGb.formatE164()).toBe('+80012345678');
    expect(dialedFromGb.getNumberType()).toBe('TOLL_FREE');
  });

  it('judges the length against the calling code alone', () => {
    const short = parsePhoneNumber('+800 1234 567');
    const long = parsePhoneNumber('+800 1234 56789');

    expect(short.isPossibleWithReason()).toBe('TOO_SHORT');
    expect(short.getValidationError()).toEqual({ kind: 'TOO_SHORT', minLength: 8 });
    expect(long.isPossibleWithReason()).toBe('TOO_LONG');
    expect(long.getValidationError()).toEqual({ kind: 'TOO_LONG', maxLength: 8 });
  });

  it('reports a pattern mismatch for a possible number no type of the calling code accepts', () => {
    const phone = parsePhoneNumber('+800 0234 5678');

    expect(phone.isPossible()).toBe(true);
    expect(phone.isValid()).toBe(false);
    expect(phone.getNumberType()).toBe('UNKNOWN');
    expect(phone.getValidationError()).toEqual({ kind: 'PATTERN_MISMATCH' });
  });

  it('keeps an extension behind a non-geographical number', () => {
    const phone = parsePhoneNumber('+800 1234 5678 ext. 22');

    expect(phone.isValid()).toBe(true);
    expect(phone.getExtension()).toBe('22');
    expect(phone.formatInternational()).toBe('+800 1234 5678 ext. 22');
    expect(phone.formatRfc3966()).toBe('tel:+800-1234-5678;ext=22');
  });
});

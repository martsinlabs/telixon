import { parsePhoneNumber, type PhoneNumber, type RegionCode } from '@telixon/core';
import { keepsCallingCodeInInput } from '../../utils/calling-code-in-input';
import type { TelixonPhoneFieldOptions } from '../models';

/**
 * Text for the widget to read, plus the region to read it under. With `region` null the text carries
 * its own calling code, which names the region.
 */
export type WidgetWrite = {
  readonly region: RegionCode | null;
  readonly text: string;
};

/** Wraps a value from the page, an E.164 number or `''` to clear the field. `null` clears it too. */
export function valueWrite(value: string | null): WidgetWrite {
  return { region: null, text: value ?? '' };
}

/**
 * Prepares `write` for the widget. When the field keeps the calling code outside the input, an E.164
 * text gets split into the region and the national digits, formatted nationally for a national field.
 * Anything else passes through untouched.
 */
export function toWidgetWrite(write: WidgetWrite, options: TelixonPhoneFieldOptions): WidgetWrite {
  if (write.region !== null || keepsCallingCodeInInput(options) || !write.text.startsWith('+')) return write;

  const phoneNumber: PhoneNumber = parsePhoneNumber(write.text);
  const region: RegionCode | null = phoneNumber.getRegion();
  if (region === null) return write;

  const nationalNumber: string = phoneNumber.getNationalNumber();
  // A national widget reads the number as dialed at home, with the trunk prefix, while the other shows the bare national number.
  return {
    region,
    text: options.mode === 'national' ? (phoneNumber.formatNational() ?? nationalNumber) : nationalNumber,
  };
}

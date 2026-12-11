import { getRegistry } from '@telixon/core/registry';
import { firstPlusOrDigitIndex } from '@telixon/core/utils/first-plus-or-digit-index';
import { toInputString } from '@telixon/core/utils/to-input-string';
import { findRegionIndex } from '@telixon/engine';
import { ResolvedNumberState, resolveNumber } from '../number-resolver/resolve-number';
import { createPhoneNumber, PhoneNumber, toResolvedPhoneNumber } from '../phone-number';
import { ParsePhoneNumberOptions } from './models';
import { PreparedParseInput, prepareParseInput } from './utils/prepare-parse-input';

/**
 * Parses a phone number to validate, format, and inspect it. A leading `+` reads as international;
 * otherwise pass `defaultRegion`. Never throws on bad input: the returned {@link PhoneNumber} reports
 * why it is not valid.
 *
 * @param input - The number in any common notation. Spacing and punctuation are ignored; a trailing
 * extension (`ext.`, `x`, `;ext=`, and similar notations) is captured. A `tel:` URI is read with its
 * `phone-context` and `isub` parameters, and three or more letters read as keypad digits.
 * @param options - `defaultRegion` for input without a `+`; `strict` to restrict validity to it.
 * @example
 * parsePhoneNumber('+1 (415) 555-0132').formatE164(); // '+14155550132'
 * parsePhoneNumber('(415) 555-0132', { defaultRegion: 'US' }).isValid(); // true
 */
// One resolution pass detects suspect characters as it walks; only an input carrying one takes the
// ported read of parameters, trims, extension, and letters, and a second resolution over the prepared base.
export function parsePhoneNumber(input: string, options: ParsePhoneNumberOptions = {}): PhoneNumber {
  const safeInput: string = toInputString(input);
  const registry = getRegistry();
  const defaultRegionIndex: number =
    options.defaultRegion !== undefined ? findRegionIndex(registry.metadata, options.defaultRegion) : -1;
  const strict: boolean = options.strict ?? false;

  const startIndex: number = firstPlusOrDigitIndex(safeInput);
  const leadingCode: number = startIndex === -1 ? 0 : safeInput.charCodeAt(startIndex);
  const hasLeadingPlus: boolean = leadingCode === 0x2b || leadingCode === 0xff0b;
  const resolved: ResolvedNumberState = resolveNumber({
    input: safeInput,
    hasLeadingPlus,
    seedCallingCodeIndex: -1,
    defaultRegionIndex,
    regionFilter: null,
    numberTypeFilter: null,
    strict,
    detectExtensionSuspect: true,
  });
  if (!resolved.extensionSuspect) {
    return createPhoneNumber(toResolvedPhoneNumber(resolved, defaultRegionIndex, null));
  }

  const prepared: PreparedParseInput = prepareParseInput(safeInput);

  // The first resolution stands when the prepared base holds the same digits in the same read mode:
  // the walk ignores non-digits, so the base resolves to the same state.
  const baseLeadingCode: number = prepared.base.charCodeAt(0);
  const baseHasLeadingPlus: boolean = baseLeadingCode === 0x2b || baseLeadingCode === 0xff0b;
  if (prepared.extension === null && !prepared.rewritten && baseHasLeadingPlus === hasLeadingPlus) {
    return createPhoneNumber(toResolvedPhoneNumber(resolved, defaultRegionIndex, null));
  }

  const rebased: ResolvedNumberState = resolveNumber({
    input: prepared.base,
    hasLeadingPlus: baseHasLeadingPlus,
    seedCallingCodeIndex: -1,
    defaultRegionIndex,
    regionFilter: null,
    numberTypeFilter: null,
    strict,
  });
  return createPhoneNumber(toResolvedPhoneNumber(rebased, defaultRegionIndex, prepared.extension));
}

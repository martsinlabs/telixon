import { CallingCodeNotInstalledError } from '@telixon/core/errors';
import { BinaryFilter, NumberTypeFilter } from '@telixon/core/models';
import { getRegistry } from '@telixon/core/registry';
import { firstPlusOrDigitIndex } from '@telixon/core/utils/first-plus-or-digit-index';
import { findCallingCodeIndex, getCallingCodeDigits } from '@telixon/engine';
import { NumberResolverSnapshot } from '../../number-resolver/models';
import { ResolvedNumberState, resolveNumber } from '../../number-resolver/resolve-number';
import { parsePhoneNumber } from '../../parse-phone-number';
import { readParseCandidate } from '../../parse-phone-number/utils/prepare-parse-input';
import { PhoneNumber } from '../../phone-number';
import { collectDigits } from './collect-digits';

const LETTERS = /[A-Za-z]/g;

/** A pasted text read as one international number. */
export interface PastedInternationalNumber {
  readonly pending: false;
  /** The number in international form, without a written trunk prefix and without an extension. */
  readonly text: string;
  readonly resolved: ResolvedNumberState;
  readonly snapshot: NumberResolverSnapshot;
}

/** A pasted international number whose calling code is not installed. The controller holds it as typed and reads the text again once the code arrives. */
export interface PendingInternationalPaste {
  readonly pending: true;
  /** The completed calling code whose segment is not installed. */
  readonly callingCodeIndex: number;
  /** The digits pasted after the calling code, as they are. */
  readonly nationalDigits: string;
}

export type InternationalPasteRead = PastedInternationalNumber | PendingInternationalPaste;

// The calling code the pasted digits completed, as the query named it, and the digits after it.
function readPendingPaste(callingCode: string, digitsText: string): PendingInternationalPaste {
  const { metadata } = getRegistry();
  const callingCodeIndex: number = findCallingCodeIndex(metadata, Number(callingCode));
  const callingCodeLength: number = getCallingCodeDigits(metadata, callingCodeIndex).length;
  return { pending: true, callingCodeIndex, nationalDigits: collectDigits(digitsText).slice(callingCodeLength) };
}

/**
 * Reads `text` as one whole international number: a plus before any digit, a complete calling code,
 * and a national part. Whatever a clipboard puts in front of the plus, such as a label, a `tel:`
 * scheme, quotes or a text direction mark, is skipped. Text that carries no such number returns
 * `null`, which leaves it to the ordinary edit path. A written trunk prefix and an extension are
 * dropped, since no field shows them. A number whose calling code is not installed comes back as
 * the pending read, which names the code.
 */
export function readInternationalPaste(
  text: string,
  defaultRegionIndex: number,
  regionFilter: BinaryFilter | null,
  numberTypeFilter: NumberTypeFilter | null,
): InternationalPasteRead | null {
  const start: number = firstPlusOrDigitIndex(text);
  const code: number = start === -1 ? 0 : text.charCodeAt(start);
  if (code !== 0x2b && code !== 0xff0b) return null;
  // The number from its plus on, with the plus written the way the parser reads it.
  const trimmed: string = `+${text.slice(start + 1)}`;
  if (collectDigits(trimmed) === '') return null;

  // A clipboard carries words around a number and a field holds digits alone, so letters stay unread here, the way the controllers leave them; the extension comes off first so its label is not among them.
  const digitsText: string = readParseCandidate(trimmed).base.replace(LETTERS, '');

  // A number of a region that is not installed cannot be read yet. The pending read names its calling code, and the controller keeps the text to read again after the install.
  let parsed: PhoneNumber;
  try {
    parsed = parsePhoneNumber(digitsText);
  } catch (error) {
    if (error instanceof CallingCodeNotInstalledError) return readPendingPaste(error.callingCode, digitsText);
    throw error;
  }
  const callingCode: string | null = parsed.getCallingCode();
  const nationalNumber: string = parsed.getNationalNumber();
  if (callingCode === null || nationalNumber === '') return null;

  // The number as the field must hold it, read the way every other value is read.
  const pasted: string = `+${callingCode}${nationalNumber}`;
  const resolved: ResolvedNumberState = resolveNumber({
    input: pasted,
    hasLeadingPlus: true,
    seedCallingCodeIndex: -1,
    defaultRegionIndex,
    regionFilter,
    numberTypeFilter,
    // The number's own region decides here; a strict field pins the region after this read.
    strict: false,
  });
  const { snapshot } = resolved;
  if (!snapshot.callingCodeCompleted || snapshot.nationalDigits === '') return null;

  return { pending: false, text: pasted, resolved, snapshot };
}

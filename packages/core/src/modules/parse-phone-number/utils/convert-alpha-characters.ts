import { isViablePhoneNumber } from './strip-extension';

// Port of libphonenumber's alpha normalization (VALID_ALPHA_PHONE_PATTERN, ALPHA_MAPPINGS): a viable
// number written with three or more letters, such as a vanity number, reads each letter as the keypad
// digit under it. Fewer letters stay unread, as normalizeDigitsOnly leaves them.
const MIN_LETTER_COUNT = 3;

// The keypad digit of each letter, A through Z.
const KEYPAD_DIGIT_BY_LETTER = '22233344455566677778889999';

const UPPER_A_CHAR_CODE = 0x41;
const UPPER_Z_CHAR_CODE = 0x5a;
const LOWER_A_CHAR_CODE = 0x61;
const LOWER_Z_CHAR_CODE = 0x7a;
const LOWERCASE_BIT = 0x20;

function isLetterCharCode(charCode: number): boolean {
  return (
    (charCode >= UPPER_A_CHAR_CODE && charCode <= UPPER_Z_CHAR_CODE) ||
    (charCode >= LOWER_A_CHAR_CODE && charCode <= LOWER_Z_CHAR_CODE)
  );
}

/** The text with its letters read as keypad digits when it is a viable number carrying three or more; the text itself otherwise. */
export function convertAlphaCharacters(text: string): string {
  let letters = 0;
  for (let index = 0; index < text.length; index++) {
    if (isLetterCharCode(text.charCodeAt(index))) letters++;
  }
  if (letters < MIN_LETTER_COUNT || !isViablePhoneNumber(text)) return text;

  let converted = '';
  for (let index = 0; index < text.length; index++) {
    const charCode: number = text.charCodeAt(index);
    converted += isLetterCharCode(charCode)
      ? KEYPAD_DIGIT_BY_LETTER.charAt((charCode | LOWERCASE_BIT) - LOWER_A_CHAR_CODE)
      : text.charAt(index);
  }
  return converted;
}

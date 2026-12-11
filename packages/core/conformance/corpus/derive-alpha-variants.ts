import { CorpusCase, RenderedExample } from './models';

// One letter under each keypad digit carrying letters; 0 and 1 carry none.
const LETTER_BY_DIGIT: ReadonlyMap<string, string> = new Map([
  ['2', 'A'],
  ['3', 'D'],
  ['4', 'G'],
  ['5', 'J'],
  ['6', 'M'],
  ['7', 'P'],
  ['8', 'T'],
  ['9', 'W'],
]);

// Google reads letters from the third letter on, and only after the first three digits.
const LETTER_COUNT = 3;
const MIN_LEADING_DIGITS = 3;

// Three letters after a complete number, which Google reads as three more digits.
const TRAILING_WORD = ' abc';

const ZERO_CHAR_CODE = 48;
const NINE_CHAR_CODE = 57;
const UPPER_A_CHAR_CODE = 65;
const UPPER_Z_CHAR_CODE = 90;

// The international rendering with its last three letterable digits written as letters, or null when
// fewer than three digits remain in front of the first letter.
function spellWithLetters(formatted: string): string | null {
  const characters: string[] = formatted.split('');
  let placed = 0;
  for (let index = characters.length - 1; index >= 0 && placed < LETTER_COUNT; index--) {
    const letter: string | undefined = LETTER_BY_DIGIT.get(characters[index]!);
    if (letter === undefined) continue;
    characters[index] = letter;
    placed++;
  }
  if (placed < LETTER_COUNT) return null;

  let leadingDigits = 0;
  for (const character of characters) {
    const code: number = character.charCodeAt(0);
    if (code >= ZERO_CHAR_CODE && code <= NINE_CHAR_CODE) leadingDigits++;
    else if (code >= UPPER_A_CHAR_CODE && code <= UPPER_Z_CHAR_CODE) break;
  }
  return leadingDigits >= MIN_LEADING_DIGITS ? characters.join('') : null;
}

// Letters in a number: a vanity spelling of every example, which both sides must read back to the
// example, and a trailing word after the E.164, which both sides must read as three more digits.
export function deriveAlphaVariants(renderedExamples: readonly RenderedExample[]): CorpusCase[] {
  const variants: CorpusCase[] = [];

  for (const { example, rendered } of renderedExamples) {
    const spelled: string | null = rendered.formatInternational ? spellWithLetters(rendered.formatInternational) : null;
    if (spelled !== null) {
      variants.push({ family: 'display-variant', kind: 'alpha-vanity', input: spelled, source: example });
    }

    variants.push({
      family: 'mutation',
      kind: 'trailing-letters',
      input: example.e164 + TRAILING_WORD,
      source: example,
    });
  }

  return variants;
}

import { getRegistry } from '@telixon/core/registry';
import {
  formatNumber,
  FormattedNumber,
  FormattingContext,
  FormattingDirection,
  getRegionNationalPrefix,
  INPUT_MASK_VARIANT,
} from '@telixon/engine';
import { buildFormattingContext } from '../../../number-resolver/utils/build-formatting-context';
import { pickFormatMask } from '../../../number-resolver/utils/format-masks';
import { TypedNationalDigits } from './strip-typed-national-prefix';

// Separates the typed digits written in front of the number from the number's own grouping.
const TYPED_FRONT_SEPARATOR = ' ';

// The groupings tried without the national prefix, in order: the national one, then the international one of the same format.
const PLAIN_VARIANTS: readonly number[] = [INPUT_MASK_VARIANT.NATIONAL, INPUT_MASK_VARIANT.INTERNATIONAL];

const ZERO_CHAR_CODE = 48;
const NINE_CHAR_CODE = 57;

/** The field's text under one format, with the caret. */
export interface TypedRendering {
  readonly value: string;
  readonly caretIndex: number;
}

/** Whether the digit characters of `formatted` read exactly as the typed digits from `typedStart` on. */
export function renderedDigitsEqualTyped(formatted: string, typedDigits: string, typedStart: number = 0): boolean {
  let typedIndex: number = typedStart;
  for (let index = 0; index < formatted.length; index++) {
    const charCode: number = formatted.charCodeAt(index);
    if (charCode < ZERO_CHAR_CODE || charCode > NINE_CHAR_CODE) continue;
    if (typedIndex === typedDigits.length || typedDigits.charCodeAt(typedIndex) !== charCode) return false;
    typedIndex++;
  }
  return typedIndex === typedDigits.length;
}

// Renders the display digits in the format's mask of one variant; null when the format has none. The caret is the count of the rendering's digits before it.
function renderMask(
  callingCodeIndex: number,
  formatPosition: number,
  variant: number,
  displayDigits: string,
  nationalPrefix: string | undefined,
  rawCaretIndex: number,
  direction: FormattingDirection,
): FormattedNumber | null {
  const mask: string | undefined = pickFormatMask(callingCodeIndex, formatPosition, variant, displayDigits.length);
  if (mask === undefined) return null;
  const context: FormattingContext = buildFormattingContext(
    mask,
    displayDigits,
    getRegistry().placeholders,
    nationalPrefix,
  );
  return formatNumber(context, { rawCaretIndex, direction });
}

// The front digits stand before the rendering with a separator after them. The caret keeps its place inside the front, while at the end of the front or beyond it lands in the rendering past the separator, where a caret after a digit belongs.
function withFront(front: string, rendered: FormattedNumber, caretIndex: number): TypedRendering {
  if (front === '') return { value: rendered.formatted, caretIndex: rendered.caretIndex };
  return {
    value: front + TYPED_FRONT_SEPARATOR + rendered.formatted,
    caretIndex:
      caretIndex < front.length ? caretIndex : front.length + TYPED_FRONT_SEPARATOR.length + rendered.caretIndex,
  };
}

/**
 * Renders the typed digits under one format. The field's digit characters are the typed digits, in
 * order. Google's national format writes the national prefix in front, and it renders the field
 * while its digits are the typed ones: 07400 123456 in the United Kingdom, 8 029 123-45-67 in
 * Belarus. Otherwise the digits group without the prefix and the digits the strip took in front
 * stand before them as typed, the way Google libphonenumber's as-you-type formatter keeps an
 * extracted prefix: 8 29 123-45-67 in Belarus without the 0 of the area code, 0 29 123-45-67 and
 * 8 612 34567 for the alternative prefixes of Belarus and Lithuania, 015 11 91234-5678 for a
 * Brazilian carrier code. A national grouping hiding a typed digit, such as the mobile 9 the
 * Argentine 11 15-2345-6789 implies, gives way to the international grouping of the same format,
 * 9 11 2345-6789. Null when no grouping reads as the typed digits.
 */
export function renderTypedDigits(
  callingCodeIndex: number,
  regionIndex: number,
  formatPosition: number,
  typed: TypedNationalDigits,
  typedDigits: string,
  caretIndex: number,
  direction: FormattingDirection,
): TypedRendering | null {
  const { displayDigits } = typed;

  if (typed.nationalPrefixTyped) {
    const nationalPrefix: string | undefined = getRegionNationalPrefix(getRegistry().metadata, regionIndex);
    const prefixed: FormattedNumber | null =
      nationalPrefix === undefined
        ? null
        : renderMask(
            callingCodeIndex,
            formatPosition,
            INPUT_MASK_VARIANT.NATIONAL_WITH_PREFIX,
            displayDigits,
            nationalPrefix,
            caretIndex,
            direction,
          );
    if (prefixed !== null && renderedDigitsEqualTyped(prefixed.formatted, typedDigits)) {
      return { value: prefixed.formatted, caretIndex: prefixed.caretIndex };
    }
  }

  const front: string = typedDigits.slice(0, typed.frontLength);
  const rawCaretIndex: number = Math.max(0, caretIndex - front.length);
  for (const variant of PLAIN_VARIANTS) {
    const plain: FormattedNumber | null = renderMask(
      callingCodeIndex,
      formatPosition,
      variant,
      displayDigits,
      undefined,
      rawCaretIndex,
      direction,
    );
    if (plain !== null && renderedDigitsEqualTyped(plain.formatted, typedDigits, front.length)) {
      return withFront(front, plain, caretIndex);
    }
  }
  return null;
}

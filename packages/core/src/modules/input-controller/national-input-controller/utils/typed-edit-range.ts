/** A typed range an edit replaces, with the typed caret position the edit leaves behind. */
export interface TypedEditRange {
  readonly start: number;
  readonly end: number;
  readonly caretIndex: number;
}

const ZERO_CHAR_CODE = 48;
const NINE_CHAR_CODE = 57;

/** Counts the digit characters of `value` strictly before `position`. */
export function countDigitsBefore(value: string, position: number): number {
  const limit: number = Math.max(0, Math.min(position, value.length));
  let count = 0;
  for (let index = 0; index < limit; index++) {
    const charCode: number = value.charCodeAt(index);
    if (charCode >= ZERO_CHAR_CODE && charCode <= NINE_CHAR_CODE) count++;
  }
  return count;
}

/**
 * Maps a selection in the rendered value onto the typed digits. The rendered digit characters are
 * the typed digits in order, so a position maps by the digits before it. The caret of the edit is
 * the range start, before any text the edit inserts.
 */
export function typedRangeForSelection(
  typedLength: number,
  value: string,
  selectionStart: number,
  selectionEnd: number,
): TypedEditRange {
  const start: number = Math.min(countDigitsBefore(value, selectionStart), typedLength);
  const end: number = Math.max(start, Math.min(countDigitsBefore(value, selectionEnd), typedLength));
  return { start, end, caretIndex: start };
}

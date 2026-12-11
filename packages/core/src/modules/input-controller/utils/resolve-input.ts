import { digitValue, FIRST_MAPPED_SCRIPT } from '@telixon/core/utils/digit-value';
import { CaretIndex, DigitSink, InputChange } from '../models';

/**
 * Extracts the digits of the value after the change and hands them to `sink` in order.
 *
 * @param value Raw input value.
 * @param change Input change description.
 * @param sink Receives each extracted digit through `advance`.
 * @returns Caret index relative to the extracted digit sequence.
 */
export function resolveInput(value: string, change: InputChange, sink: DigitSink): CaretIndex {
  const valueLength: number = value.length;
  const selectionStart: number = Math.max(0, Math.min(change.selectionStart, valueLength));
  const selectionEnd: number = Math.max(selectionStart, Math.min(change.selectionEnd, valueLength));

  let digit: number;
  let code: number;
  let digitIndex = 0;

  // ---- BEFORE ----
  for (let i = 0; i < selectionStart; i++) {
    code = value.charCodeAt(i);
    digit = code - 48;
    // ASCII answers inline; only a character above the Latin blocks reaches the script reader.
    if (digit < 0 || digit > 9) {
      if (code < FIRST_MAPPED_SCRIPT) continue;
      digit = digitValue(code);
      if (digit === -1) continue;
    }
    sink.advance(digit);
    digitIndex++;
  }

  // ---- INSERT ----
  for (let i = 0; i < change.insertText.length; i++) {
    code = change.insertText.charCodeAt(i);
    digit = code - 48;
    if (digit < 0 || digit > 9) {
      if (code < FIRST_MAPPED_SCRIPT) continue;
      digit = digitValue(code);
      if (digit === -1) continue;
    }
    sink.advance(digit);
    digitIndex++;
  }

  const caretIndex: number = digitIndex;

  // ---- AFTER ----
  for (let i = selectionEnd; i < valueLength; i++) {
    code = value.charCodeAt(i);
    digit = code - 48;
    if (digit < 0 || digit > 9) {
      if (code < FIRST_MAPPED_SCRIPT) continue;
      digit = digitValue(code);
      if (digit === -1) continue;
    }
    sink.advance(digit);
    digitIndex++;
  }

  return caretIndex;
}

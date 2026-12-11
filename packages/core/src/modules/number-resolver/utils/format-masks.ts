import { getRegistry } from '@telixon/core/registry';
import { getFormatInputMask, getFormatLongestInputMask, hasFormatInputMask } from '@telixon/engine';

// True when the format carries any mask for the variant.
export function hasMaskVariant(callingCodeIndex: number, formatPosition: number, variant: number): boolean {
  return hasFormatInputMask(getRegistry().formatsOf(callingCodeIndex), formatPosition, variant);
}

// Display mask for an NSN of `totalLength`, else the variant's longest mask while still typing (no exact entry yet).
export function pickFormatMask(
  callingCodeIndex: number,
  formatPosition: number,
  variant: number,
  totalLength: number,
): string | undefined {
  const formats = getRegistry().formatsOf(callingCodeIndex);
  return (
    getFormatInputMask(formats, formatPosition, variant, totalLength) ??
    getFormatLongestInputMask(formats, formatPosition, variant)
  );
}

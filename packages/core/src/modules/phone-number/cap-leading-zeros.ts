// Google keeps at most ten leading zeros of a national number, a defensive cap of its JavaScript port against all-zero input.
const MAX_LEADING_ZEROS = 10;
const CAPPED_ZEROS: string = '0'.repeat(MAX_LEADING_ZEROS);
const ZERO_RUN_OVER_CAP: string = '0'.repeat(MAX_LEADING_ZEROS + 1);

// The national digits with their leading zeros capped at ten; an all-zero number keeps its last zero as the number itself, as Google counts it.
export function capLeadingZeros(nationalDigits: string): string {
  if (!nationalDigits.startsWith(ZERO_RUN_OVER_CAP)) return nationalDigits;
  let leadingZeros: number = MAX_LEADING_ZEROS;
  while (leadingZeros < nationalDigits.length - 1 && nationalDigits.charCodeAt(leadingZeros) === 48) leadingZeros++;
  return CAPPED_ZEROS + nationalDigits.slice(leadingZeros);
}

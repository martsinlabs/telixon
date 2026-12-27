import type { ValidationError } from '@telixon/core';

/** The verdict line of the state panel, the kind of the fault with the figure behind it. */
export function describeVerdict(error: ValidationError): string {
  switch (error.kind) {
    case 'TOO_SHORT':
      return `TOO_SHORT, min ${error.minLength} digits`;
    case 'TOO_LONG':
      return `TOO_LONG, max ${error.maxLength} digits`;
    case 'INVALID_LENGTH':
      return `INVALID_LENGTH, expected ${error.possibleLengths.join(' or ')} digits`;
    case 'NATIONAL_PREFIX_MISSING':
      return `NATIONAL_PREFIX_MISSING, expected ${error.expectedPrefix}`;
    default:
      return error.kind;
  }
}

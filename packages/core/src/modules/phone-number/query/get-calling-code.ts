import { ResolvedPhoneNumber } from '../models';

// The calling code the walk completed, such as '1' or '44', or null while the digits spell none.
export function getCallingCode(resolved: ResolvedPhoneNumber): string | null {
  return resolved.callingCodeIndex === -1 ? null : resolved.callingCode;
}

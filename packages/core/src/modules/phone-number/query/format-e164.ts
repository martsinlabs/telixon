import { ResolvedPhoneNumber } from '../models';

// E.164 from the calling code and the national digits, possible or not (libphonenumber formats E164 for every parsed number); null while the digits spell no calling code.
export function formatE164(resolved: ResolvedPhoneNumber): string | null {
  if (resolved.callingCodeIndex === -1) return null;
  return `+${resolved.callingCode}${resolved.nationalDigits}`;
}

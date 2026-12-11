// Port of libphonenumber's buildNationalNumberForParsing at the engine's pinned commit, the part
// reading RFC 3966 parameters. A `phone-context` holding a global number stands in front of the
// number, a domain context contributes nothing, and an empty or malformed context reads as no number
// at all. An `isub` subaddress and everything after it is cut.

const PHONE_CONTEXT_PARAMETER = ';phone-context=';
const ISDN_SUBADDRESS_PARAMETER = ';isub=';
const TEL_SCHEME = 'tel:';
const PLUS_CHAR_CODE = 0x2b;

// VALID_DIGITS and VALID_ALPHA from PhoneNumberUtil, kept as \u escapes for auditability.
const VALID_DIGITS = '0-9０-９٠-٩۰-۹';
const VALID_ALPHA = 'A-Za-z';
const ALPHANUM = VALID_ALPHA + VALID_DIGITS;

// RFC3966_GLOBAL_NUMBER_DIGITS_: a plus, then digits and visual separators with at least one digit.
const PHONE_DIGIT = `(?:[${VALID_DIGITS}]|[\\-\\.\\(\\)]?)`;
const GLOBAL_NUMBER_DIGITS = `^\\+${PHONE_DIGIT}*[${VALID_DIGITS}]${PHONE_DIGIT}*$`;

// RFC3966_DOMAINNAME_: dot-separated labels, the last one beginning with a letter.
const DOMAIN_LABEL = `[${ALPHANUM}]+(?:\\-+[${ALPHANUM}]+)*`;
const TOP_LABEL = `[${VALID_ALPHA}][${ALPHANUM}]*(?:\\-+[${ALPHANUM}]+)*`;
const DOMAIN_NAME = `^(?:${DOMAIN_LABEL}\\.)*${TOP_LABEL}\\.?$`;

// Compiled on the first phone-context seen; an input without one never pays for the patterns.
let globalNumberDigitsPattern: RegExp | undefined;
let domainNamePattern: RegExp | undefined;

function isPhoneContextValid(phoneContext: string): boolean {
  if (phoneContext.length === 0) return false;
  globalNumberDigitsPattern ??= new RegExp(GLOBAL_NUMBER_DIGITS);
  domainNamePattern ??= new RegExp(DOMAIN_NAME);
  return globalNumberDigitsPattern.test(phoneContext) || domainNamePattern.test(phoneContext);
}

export interface PhoneContextRead {
  // The text to read the number from.
  readonly text: string;
  // True when a phone-context supplied the text, which libphonenumber reads without the possible-number trim.
  readonly fromPhoneContext: boolean;
}

/**
 * Reads the RFC 3966 `phone-context` parameter the way libphonenumber does. Without one the input
 * stands as it is. A global number as context goes in front of the part between `tel:` and the
 * parameter; a domain context contributes nothing. `null` for an empty or malformed context, which
 * libphonenumber rejects as no number.
 */
export function readPhoneContext(input: string): PhoneContextRead | null {
  const contextIndex: number = input.indexOf(PHONE_CONTEXT_PARAMETER);
  if (contextIndex === -1) return { text: input, fromPhoneContext: false };

  const contextStart: number = contextIndex + PHONE_CONTEXT_PARAMETER.length;
  const contextEnd: number = input.indexOf(';', contextStart);
  const phoneContext: string = contextEnd === -1 ? input.slice(contextStart) : input.slice(contextStart, contextEnd);
  if (!isPhoneContextValid(phoneContext)) return null;

  const schemeIndex: number = input.indexOf(TEL_SCHEME);
  const numberStart: number = schemeIndex === -1 ? 0 : schemeIndex + TEL_SCHEME.length;
  // substring, as in the port: a scheme written after the context still yields the text between the two.
  const numberPart: string = input.substring(numberStart, contextIndex);
  const globalNumber: string = phoneContext.charCodeAt(0) === PLUS_CHAR_CODE ? phoneContext : '';
  return { text: globalNumber + numberPart, fromPhoneContext: true };
}

/** Cuts the RFC 3966 `isub` parameter and everything after it; a text beginning with it stays whole, as in libphonenumber. */
export function cutIsdnSubaddress(text: string): string {
  const subaddressIndex: number = text.indexOf(ISDN_SUBADDRESS_PARAMETER);
  return subaddressIndex > 0 ? text.slice(0, subaddressIndex) : text;
}

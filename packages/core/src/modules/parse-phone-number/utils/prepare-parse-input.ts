import { convertAlphaCharacters } from './convert-alpha-characters';
import { ExtractedCandidate, extractPossibleNumber } from './extract-possible-number';
import { cutIsdnSubaddress, PhoneContextRead, readPhoneContext } from './rfc3966-parameters';
import { stripExtension } from './strip-extension';

export interface PreparedParseInput {
  // The text the resolver walks: RFC 3966 parameters read, trims applied, extension split off.
  readonly base: string;
  readonly extension: string | null;
  // True when the base holds other digits than the raw input: a phone-context, a cut subaddress or second number, or letters read as digits.
  readonly rewritten: boolean;
}

// The read libphonenumber's parseHelper does before extracting the calling code, short of the letters: the RFC 3966 parameters, the possible-number trim, the extension.
export function readParseCandidate(input: string): PreparedParseInput {
  const read: PhoneContextRead | null = readPhoneContext(input);
  if (read === null) return { base: '', extension: null, rewritten: true };

  let candidate: string;
  let rewritten: boolean;
  if (read.fromPhoneContext) {
    candidate = read.text;
    rewritten = true;
  } else {
    const extracted: ExtractedCandidate = extractPossibleNumber(input);
    candidate = extracted.candidate;
    rewritten = extracted.secondNumberCut;
  }

  const withoutSubaddress: string = cutIsdnSubaddress(candidate);
  if (withoutSubaddress !== candidate) rewritten = true;

  const { base, extension } = stripExtension(withoutSubaddress);
  return { base, extension, rewritten };
}

// The whole read, letters included: a viable number carrying three or more reads them as keypad digits.
export function prepareParseInput(input: string): PreparedParseInput {
  const candidate: PreparedParseInput = readParseCandidate(input);
  const converted: string = convertAlphaCharacters(candidate.base);
  return converted === candidate.base
    ? candidate
    : { base: converted, extension: candidate.extension, rewritten: true };
}

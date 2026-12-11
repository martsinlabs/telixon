import { CorpusCase, RenderedExample } from './models';

const EXTENSION_DIGITS = '22';
const SUBADDRESS_DIGITS = '1234';
const DOMAIN_CONTEXT = 'example.com';

// A phone-context with nothing after it; Google reads no number from such a URI, and both sides must judge it not possible.
const EMPTY_CONTEXT_INPUTS = ['tel:2015550123;phone-context=', 'tel:+12015550123;phone-context=;ext=22'] as const;

// The RFC 3966 parameter spellings of every example: a subaddress after the URI, a global-number
// phone-context carrying the calling code before the bare national significant number, the same with
// an extension written before the context, and a domain context over the national rendering, which
// contributes nothing. Each must parse on both sides and agree with the canonical E.164.
export function deriveUriParameterVariants(renderedExamples: readonly RenderedExample[]): CorpusCase[] {
  const variants: CorpusCase[] = [];

  for (const { example, rendered } of renderedExamples) {
    const { callingCode, region } = example;

    if (rendered.formatRfc3966) {
      variants.push({
        family: 'display-variant',
        kind: 'rfc3966-isub',
        input: `${rendered.formatRfc3966};isub=${SUBADDRESS_DIGITS}`,
        source: example,
      });
    }

    const context = `;phone-context=+${callingCode}`;
    variants.push({
      family: 'display-variant',
      kind: 'rfc3966-phone-context',
      input: `tel:${rendered.getNationalNumber}${context}`,
      source: example,
    });
    variants.push({
      family: 'display-variant',
      kind: 'rfc3966-phone-context-extension',
      input: `tel:${rendered.getNationalNumber};ext=${EXTENSION_DIGITS}${context}`,
      source: example,
    });

    // The national rendering is read under its region, which a non-geographical calling code has none of.
    if (rendered.formatNational && region !== null) {
      variants.push({
        family: 'display-variant',
        kind: 'rfc3966-domain-context',
        input: `tel:${rendered.formatNational};phone-context=${DOMAIN_CONTEXT}`,
        defaultRegion: region,
        source: example,
      });
    }
  }

  for (const input of EMPTY_CONTEXT_INPUTS) {
    variants.push({ family: 'mutation', kind: 'rfc3966-empty-context', input, source: null });
  }

  return variants;
}

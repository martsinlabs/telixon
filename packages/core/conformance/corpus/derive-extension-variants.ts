import { CorpusCase, RenderedExample } from './models';

// One deterministic extension for every derived spelling.
const EXTENSION_DIGITS = '22';

// The extension spellings of every example: an explicit label on the international rendering, an
// ambiguous label on the national rendering, and the RFC 3966 parameter on the E.164 form. Each
// must parse on both sides with the extension captured and every method agreeing.
export function deriveExtensionVariants(renderedExamples: readonly RenderedExample[]): CorpusCase[] {
  const variants: CorpusCase[] = [];

  for (const { example, rendered } of renderedExamples) {
    const { region, e164 } = example;

    if (rendered.formatInternational) {
      variants.push({
        family: 'display-variant',
        kind: 'extension-explicit-label',
        input: `${rendered.formatInternational} ext. ${EXTENSION_DIGITS}`,
        source: example,
      });
    }

    // The national rendering is read under its region, which a non-geographical calling code has none of.
    if (rendered.formatNational && region !== null) {
      variants.push({
        family: 'display-variant',
        kind: 'extension-ambiguous-label',
        input: `${rendered.formatNational} x${EXTENSION_DIGITS}`,
        defaultRegion: region,
        source: example,
      });
    }

    variants.push({
      family: 'display-variant',
      kind: 'extension-rfc3966',
      input: `${e164};ext=${EXTENSION_DIGITS}`,
      source: example,
    });
  }

  return variants;
}

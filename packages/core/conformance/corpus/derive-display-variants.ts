import { CorpusCase, RenderedExample } from './models';

// Every Google-rendered spelling a user could paste (international, national, RFC3966 URI, padded E.164); each must resolve exactly like the canonical E.164 on both sides.
export function deriveDisplayVariants(renderedExamples: readonly RenderedExample[]): CorpusCase[] {
  const variants: CorpusCase[] = [];

  for (const { example, rendered } of renderedExamples) {
    const { region, e164 } = example;

    if (rendered.formatInternational) {
      variants.push({
        family: 'display-variant',
        kind: 'international-display',
        input: rendered.formatInternational,
        source: example,
      });
    }

    // The national rendering is read under its region, which a non-geographical calling code has none of.
    if (rendered.formatNational && region !== null) {
      variants.push({
        family: 'display-variant',
        kind: 'national-display',
        input: rendered.formatNational,
        defaultRegion: region,
        source: example,
      });
    }

    if (rendered.formatRfc3966) {
      variants.push({
        family: 'display-variant',
        kind: 'rfc3966-uri',
        input: rendered.formatRfc3966,
        source: example,
      });
    }

    variants.push({
      family: 'display-variant',
      kind: 'whitespace-padded',
      input: ` \t${e164} `,
      source: example,
    });
  }

  return variants;
}

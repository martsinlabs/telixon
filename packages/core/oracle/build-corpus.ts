import { REGION_CODES, RegionCode } from '@telixon/core';
import { CorpusEntry, Oracle } from './types';

// One Google example number per type for every region both sides know, then for every non-geographical calling code.
export function buildCorpus(oracle: Oracle): CorpusEntry[] {
  const supported = new Set<string>(oracle.supportedRegions());
  const regions: RegionCode[] = REGION_CODES.filter((region) => supported.has(region)).sort();

  const corpus: CorpusEntry[] = [];
  for (const region of regions) {
    const callingCode: string = oracle.countryCallingCode(region);
    for (const sampled of oracle.sampledTypes) {
      const e164: string | null = oracle.sampleExampleE164(region, sampled.id);
      if (!e164) continue;
      corpus.push({ callingCode, region, sampledType: sampled.name, e164 });
    }
  }
  for (const callingCode of oracle.globalNetworkCallingCodes()) {
    for (const sampled of oracle.sampledTypes) {
      const e164: string | null = oracle.sampleNonGeographicalExampleE164(callingCode, sampled.id);
      if (!e164) continue;
      corpus.push({ callingCode, region: null, sampledType: sampled.name, e164 });
    }
  }
  return corpus;
}

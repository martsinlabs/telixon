import { REGION_CODES, RegionCode } from '@telixon/core';
import { Oracle } from '../oracle';

// The domain every sweep covers: the regions both sides know, their distinct calling codes, and the
// non-geographical calling codes, which no region owns. Shared so the fuzz, case coverage, and
// controller checks span the same space.
export interface EnumerationDomain {
  readonly regions: readonly RegionCode[];
  readonly nonGeographicalCallingCodes: readonly string[];
  // The regions' calling codes followed by the non-geographical ones, each once.
  readonly callingCodes: readonly string[];
}

export function buildEnumerationDomain(oracle: Oracle): EnumerationDomain {
  const supported = new Set<string>(oracle.supportedRegions());
  const regions: readonly RegionCode[] = REGION_CODES.filter((region) => supported.has(region));
  const regionCallingCodes: readonly string[] = [
    ...new Set(regions.map((region) => oracle.countryCallingCode(region))),
  ];
  const nonGeographicalCallingCodes: readonly string[] = oracle.globalNetworkCallingCodes();
  return {
    regions,
    nonGeographicalCallingCodes,
    callingCodes: [...regionCallingCodes, ...nonGeographicalCallingCodes],
  };
}

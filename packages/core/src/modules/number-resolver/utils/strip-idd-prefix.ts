import { matchRegionInternationalPrefix, Metadata } from '@telixon/engine';

// libphonenumber maybeStripInternationalPrefixAndNormalize: the digits after a leading IDD prefix of the region, read as an international number. Null when none leads, which the engine also answers when a '0' follows the prefix, as no calling code starts with it. Needs the region's calling code installed.
export function stripIddPrefix(digits: string, metadata: Metadata, regionIndex: number): string | null {
  const end: number = matchRegionInternationalPrefix(metadata, regionIndex, digits);
  if (end <= 0) return null;
  return digits.slice(end);
}

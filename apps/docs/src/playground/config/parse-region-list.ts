import type { RegionCode } from '@telixon/core';
import { isRegionCode } from './is-region-code';

/** The region codes in a free-text list, upper-cased, in order, without repeats or unknown entries. */
export function parseRegionList(raw: string): readonly RegionCode[] {
  const codes: RegionCode[] = [];
  for (const entry of raw.toUpperCase().split(/[^A-Z]+/)) {
    if (isRegionCode(entry) && !codes.includes(entry)) codes.push(entry);
  }
  return codes;
}

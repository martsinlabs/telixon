import { getRegistry } from '@telixon/core/registry';
import {
  forEachSegmentExactRegion,
  getPrefixRegions,
  getRegionCallingCodeIndex,
  getSegmentVerdict,
  getVerdictRegionIndex,
  hasRegionLeadingDigits,
  isRegionLeadingDigitsSatisfied,
  NO_REGION,
  RegionCode,
  Segment,
  VERDICT_LENGTH_COUNT,
  VERDICT_NO_REGION,
} from '@telixon/engine';
import { ResolvedWalk } from '../models';
import { resolveExactMatchedTypeIdMask } from './resolve-exact-matched-types';
import { walkEndState } from './walk-end-state';

const NO_REGIONS: readonly number[] = [];

// Regions with any exact acceptance at (endState, length), collected in one scan of the state's exact list.
function collectExactRegions(segment: Segment, endState: number, nationalLength: number): readonly number[] {
  const exactRegions: number[] = [];
  forEachSegmentExactRegion(segment, endState, nationalLength, (regionIndex) => {
    exactRegions.push(regionIndex);
  });
  return exactRegions;
}

// libphonenumber getRegionCodeForNumberFromRegionList: a region with leadingDigits matches when the national digits, walked through the region's own calling code, satisfy them; a region without matches when a concrete type accepts the number. A region whose calling code is not installed has nothing to match against.
function matchesRegion(regionIndex: number, walk: ResolvedWalk, exactRegions: readonly number[]): boolean {
  const registry = getRegistry();
  const callingCodeIndex: number = getRegionCallingCodeIndex(registry.metadata, regionIndex);
  if (!registry.isCallingCodeInstalled(callingCodeIndex)) return false;
  if (hasRegionLeadingDigits(registry.metadata, regionIndex)) {
    const regionSegment: Segment = registry.segmentOf(callingCodeIndex);
    const endState: number = walkEndState(regionSegment, 0, walk.nationalDigits);
    return isRegionLeadingDigitsSatisfied(regionSegment, endState, regionIndex);
  }
  if (walk.segment === null || !exactRegions.includes(regionIndex)) return false;
  return (
    resolveExactMatchedTypeIdMask(walk.segment, walk.endState, walk.nationalDigits.length, regionIndex, null) !== 0
  );
}

// libphonenumber getRegionCodeForNumber as a row index: the first region (main-first) the number matches, or NO_REGION; a region filter narrows the scan. The row of a non-geographical calling code counts, although it names no region.
export function resolveRegionIndex(walk: ResolvedWalk): number {
  const { callingCodeState, segment, endState, nationalDigits, regionFilter } = walk;
  if (callingCodeState === -1) return NO_REGION;

  const registry = getRegistry();
  const regions: Uint16Array = getPrefixRegions(registry.prefix, callingCodeState);

  if (regions.length === 1) {
    const regionIndex: number = regions[0]!;
    return regionFilter !== null && regionFilter[regionIndex] === 0 ? NO_REGION : regionIndex;
  }

  const exactRegions: readonly number[] =
    segment === null ? NO_REGIONS : collectExactRegions(segment, endState, nationalDigits.length);
  for (const regionIndex of regions) {
    if (regionFilter !== null && regionFilter[regionIndex] === 0) continue;
    if (matchesRegion(regionIndex, walk, exactRegions)) return regionIndex;
  }

  return NO_REGION;
}

// libphonenumber getRegionCodeForNumber: the region of the matched row, or null when no row matches or the row names no region.
export function resolveRegionCode(walk: ResolvedWalk): RegionCode | null {
  const regionIndex: number = resolveRegionIndex(walk);
  if (regionIndex === NO_REGION) return null;
  return getRegistry().regionIds[regionIndex] ?? null;
}

// Verdict-first region resolution: one baked lookup at (endState, length). Verdicts are unfiltered, which sends a region filter down the explicit path.
export function resolveRegionCodeFast(walk: ResolvedWalk): RegionCode | null {
  const { segment, endState, nationalDigits, regionFilter } = walk;
  const length: number = nationalDigits.length;

  if (regionFilter === null && segment !== null && length < VERDICT_LENGTH_COUNT) {
    const regionIndex: number = getVerdictRegionIndex(getSegmentVerdict(segment, endState, length));
    if (regionIndex === VERDICT_NO_REGION) return null;
    return getRegistry().regionIds[regionIndex] ?? null;
  }

  return resolveRegionCode(walk);
}

import { NumberTypeFilter } from '@telixon/core/models';
import { getRegistry } from '@telixon/core/registry';
import {
  containsLength,
  getRegionGeneralDescTypePosition,
  getRegionPossibleLengthMask,
  getRegionTypeId,
  getRegionTypePositionMask,
  getRegionTypePossibleLengthMask,
  getSegmentExactTypeMask,
  Segment,
} from '@telixon/engine';

// general-desc pattern matches the whole number (libphonenumber maybeStripNationalPrefix viability test); pattern-only.
export function isGeneralDescExactMatch(
  segment: Segment,
  endState: number,
  nationalLength: number,
  regionIndex: number,
): boolean {
  const generalDescPosition: number = getRegionGeneralDescTypePosition(getRegistry().metadata, regionIndex);
  if (generalDescPosition < 0) return false;

  const exactMask: number = getSegmentExactTypeMask(segment, endState, regionIndex, nationalLength);
  return (exactMask & (1 << generalDescPosition)) !== 0;
}

// libphonenumber getNumberTypeHelper over exact acceptance: type-id bitset matching the whole number and its length, gated by general-desc. Zero = UNKNOWN.
export function resolveExactMatchedTypeIdMask(
  segment: Segment,
  endState: number,
  nationalLength: number,
  regionIndex: number,
  numberTypeFilter: NumberTypeFilter | null,
): number {
  const { metadata } = getRegistry();
  const generalDescPosition: number = getRegionGeneralDescTypePosition(metadata, regionIndex);
  if (generalDescPosition < 0) return 0;

  const exactMask: number = getSegmentExactTypeMask(segment, endState, regionIndex, nationalLength);
  if ((exactMask & (1 << generalDescPosition)) === 0) return 0;
  if (!containsLength(getRegionPossibleLengthMask(metadata, regionIndex), nationalLength)) return 0;

  let mask: number = exactMask & ~(1 << generalDescPosition);
  if (numberTypeFilter !== null) mask &= getRegionTypePositionMask(metadata, regionIndex, numberTypeFilter);

  let matchedTypeIdMask = 0;
  while (mask !== 0) {
    const typePosition: number = 31 - Math.clz32(mask & -mask);
    mask &= mask - 1;

    // The engine's per-type mask already carries the general-desc length inheritance.
    if (!containsLength(getRegionTypePossibleLengthMask(metadata, regionIndex, typePosition), nationalLength)) continue;

    matchedTypeIdMask |= 1 << getRegionTypeId(metadata, regionIndex, typePosition);
  }

  return matchedTypeIdMask;
}

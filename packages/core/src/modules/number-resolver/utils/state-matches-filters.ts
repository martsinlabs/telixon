import { BinaryFilter, NumberTypeFilter } from '@telixon/core/models';
import { getRegistry } from '@telixon/core/registry';
import {
  forEachCandidate,
  forEachPrefixRegion,
  getCandidateConcreteTypeMask,
  getRegionTypePositionMask,
  Segment,
} from '@telixon/engine';

// Whether the state keeps some allowed region in play. A prefix state (no segment yet) lists the regions of the calling codes under it, and only the region filter applies there; a segment state carries candidates, where the number-type filter applies too.
export function stateMatchesFilters(
  segment: Segment | null,
  state: number,
  regionFilter: BinaryFilter | null = null,
  numberTypeFilter: NumberTypeFilter | null = null,
): boolean {
  if (regionFilter === null && numberTypeFilter === null) return true;

  const registry = getRegistry();
  let foundMatch: boolean = false;

  if (segment === null) {
    forEachPrefixRegion(registry.prefix, state, (regionIndex: number) => {
      if (regionFilter === null || regionFilter[regionIndex]) {
        foundMatch = true;
        return true;
      }
    });

    return foundMatch;
  }

  forEachCandidate(segment, state, (candidate: number, regionIndex: number) => {
    if (regionFilter !== null && regionFilter[regionIndex] === 0) return;

    // A candidate means the region is still possible, which is all a region filter asks.
    if (numberTypeFilter === null) {
      foundMatch = true;
      return true;
    }

    // Only the concrete types decide: the general description names no type a filter can admit.
    const admittedPositions: number = getRegionTypePositionMask(registry.metadata, regionIndex, numberTypeFilter);
    if ((getCandidateConcreteTypeMask(segment, candidate) & admittedPositions) !== 0) {
      foundMatch = true;
      return true;
    }
  });

  return foundMatch;
}

import { getRegistry } from '@telixon/core/registry';
import {
  findCandidate,
  getCandidateFixedDigitsEndTypeMask,
  getRegionPossibleLengthMask,
  getSegmentReachableLengthMask,
  NO_CANDIDATE,
  Segment,
  SEGMENT_DEAD,
  stepSegment,
} from '@telixon/engine';

// Whether the digits begin a number of the region: the viability test of libphonenumber's
// maybeStripNationalPrefixAndCarrierCode, read for a number still being typed. The segment walks the
// fixed digits of the patterns alone, so a dead step past them says nothing by itself. The digits lead to
// a number while the walk stays alive with the region a candidate, or once it passed the fixed digits of a
// type of the region and a length still reachable there, and possible for the region, covers the digits.
export function leadsToRegionNumber(segment: Segment, digits: string, regionIndex: number): boolean {
  let state = 0;
  let alive = true;
  for (let index = 0; index < digits.length; index++) {
    const next: number = stepSegment(segment, state, digits.charCodeAt(index) - 48);
    if (next === SEGMENT_DEAD) {
      alive = false;
      break;
    }
    state = next;
  }

  const candidate: number = findCandidate(segment, state, regionIndex);
  if (candidate === NO_CANDIDATE) return false;
  if (alive) return true;
  if (getCandidateFixedDigitsEndTypeMask(segment, candidate) === 0) return false;

  const lengthMask: number =
    getSegmentReachableLengthMask(segment, state) & getRegionPossibleLengthMask(getRegistry().metadata, regionIndex);
  return lengthMask >>> digits.length !== 0;
}

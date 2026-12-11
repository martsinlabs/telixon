import { getRegistry } from '@telixon/core/registry';
import {
  findCandidate,
  getCallingCodeCount,
  getCandidateTypeMask,
  getRegionCallingCodeIndex,
  getRegionCount,
  getRegionGeneralDescTypePosition,
  getSegmentExactTypeMaskFrom,
  NO_CANDIDATE,
  Segment,
  SEGMENT_DEAD,
  stepSegment,
} from '@telixon/engine';
import { describe, expect, it } from 'vitest';

// Every state of a segment with the digits leading to it, by breadth-first walk from the root.
function walkStates(segment: Segment): Map<number, string> {
  const states = new Map<number, string>([[0, '']]);
  const queue: number[] = [0];
  while (queue.length > 0) {
    const state: number = queue.shift()!;
    for (let digit = 0; digit <= 9; digit++) {
      const next: number = stepSegment(segment, state, digit);
      if (next === SEGMENT_DEAD || states.has(next)) continue;
      states.set(next, states.get(state)! + digit);
      queue.push(next);
    }
  }
  return states;
}

// The resolver reads a region's type profile from its candidate at the end state, so a region whose concrete pattern still accepts a number through a state must be a candidate there, with those types in its mask.
describe('engine candidates', () => {
  it('lists every region a concrete pattern still accepts through a state, with those types', () => {
    const registry = getRegistry();
    const { metadata } = registry;

    const regionsOfCallingCode: number[][] = Array.from({ length: getCallingCodeCount(metadata) }, () => []);
    for (let regionIndex = 0; regionIndex < getRegionCount(metadata); regionIndex++) {
      regionsOfCallingCode[getRegionCallingCodeIndex(metadata, regionIndex)]!.push(regionIndex);
    }

    const missingCandidates: string[] = [];
    const typesOutsideMask: string[] = [];
    for (let callingCodeIndex = 0; callingCodeIndex < regionsOfCallingCode.length; callingCodeIndex++) {
      const segment: Segment = registry.segmentOf(callingCodeIndex);
      for (const [state, digits] of walkStates(segment)) {
        for (const regionIndex of regionsOfCallingCode[callingCodeIndex]!) {
          const generalDescBit: number = 1 << getRegionGeneralDescTypePosition(metadata, regionIndex);
          const concreteExact: number = getSegmentExactTypeMaskFrom(segment, state, regionIndex, 0) & ~generalDescBit;
          if (concreteExact === 0) continue;

          const location = `${registry.regionIds[regionIndex]} at '${digits}'`;
          const candidate: number = findCandidate(segment, state, regionIndex);
          if (candidate === NO_CANDIDATE) missingCandidates.push(location);
          else if ((concreteExact & ~getCandidateTypeMask(segment, candidate)) !== 0) typesOutsideMask.push(location);
        }
      }
    }

    expect(missingCandidates).toEqual([]);
    expect(typesOutsideMask).toEqual([]);
  });
});

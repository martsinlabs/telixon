import { Registry } from '@telixon/core/registry/models';
import {
  getPrefixCallingCodeIndex,
  NO_CALLING_CODE,
  PREFIX_DEAD,
  Segment,
  SEGMENT_DEAD,
  stepPrefix,
  stepSegment,
} from '@telixon/engine';

// The engine reads a number digit by digit, moving through internal positions (stepSegment advances
// one; SEGMENT_DEAD is a dead end). The calling code walks the prefix (stepPrefix) and, once complete, names
// the calling code whose segment the national digits walk from position 0. Two questions about that
// reader build every test number set.

// The segment the national digits of a calling code walk, or null when the digits spell no calling code.
export function segmentOfCallingCode(registry: Registry, callingCode: string): Segment | null {
  let position = 0;
  for (let index = 0; index < callingCode.length; index++) {
    position = stepPrefix(registry.prefix, position, callingCode.charCodeAt(index) - 48);
    if (position === PREFIX_DEAD) return null;
  }
  const callingCodeIndex = getPrefixCallingCodeIndex(registry.prefix, position);
  return callingCodeIndex === NO_CALLING_CODE ? null : registry.segmentOf(callingCodeIndex);
}

// How many leading national digits decide the case. The frontier holds every position the reader can
// occupy at a given depth. A depth is deciding while some frontier position reacts to the digit's
// value (different digits reach different targets); past the last deciding depth every digit moves
// the reader the same way, so only the count of remaining digits matters. `maxDigits` caps the search.
export function decidingDigits(segment: Segment, fromPosition: number, maxDigits: number): number {
  let frontier = new Set<number>([fromPosition]);
  let lastDecidingDepth = -1;
  for (let depth = 0; depth < maxDigits && frontier.size > 0; depth++) {
    const nextFrontier = new Set<number>();
    for (const position of frontier) {
      if (position === SEGMENT_DEAD) continue;
      let firstTarget: number | null = null;
      let digitMatters = false;
      for (let digit = 0; digit < 10; digit++) {
        const target = stepSegment(segment, position, digit);
        if (firstTarget === null) firstTarget = target;
        else if (target !== firstTarget) digitMatters = true;
        if (target !== SEGMENT_DEAD) nextFrontier.add(target);
      }
      if (digitMatters) lastDecidingDepth = depth;
    }
    frontier = nextFrontier;
  }
  return lastDecidingDepth + 1;
}

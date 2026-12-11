import { Segment, SEGMENT_DEAD, stepSegment } from '@telixon/engine';

// Deepest non-dead state of walking `digits` through the segment from `startState` (startState itself when the first step dies).
export function walkEndState(segment: Segment, startState: number, digits: string): number {
  let endState: number = startState;
  let state: number = startState;
  for (let i = 0; i < digits.length; i++) {
    state = stepSegment(segment, state, digits.charCodeAt(i) - 48);
    if (state === SEGMENT_DEAD) break;
    endState = state;
  }
  return endState;
}

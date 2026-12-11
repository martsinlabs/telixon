import { BinaryFilter, NumberTypeFilter } from '@telixon/core/models';
import { Segment } from '@telixon/engine';

// Where a digit walk ended. The prefix spells the calling code; once it is complete the walk crosses into that
// calling code's segment, whose root is state 0. Region and type data live in the segment, keyed by the
// end state together with the national digit count, which leaves a walk still inside the prefix with none.
export interface ResolvedWalk {
  // The calling code's segment, or null while the digits spell no complete calling code.
  readonly segment: Segment | null;
  // Deepest non-dead segment state of the national digits; 0 is the root, right after the calling code.
  readonly endState: number;
  // The prefix state after the last calling-code digit, or -1 before the first one.
  readonly callingCodeState: number;
  readonly nationalDigits: string;
  readonly regionFilter: BinaryFilter | null;
}

export interface NumberResolverSnapshot extends ResolvedWalk {
  // Index of the calling code the walk completed, or -1.
  readonly callingCodeIndex: number;
  // The completed calling code whose segment is not installed, or -1. The walk stopped at it. A query throws CallingCodeNotInstalledError and a controller reports the code as pending.
  readonly pendingCallingCodeIndex: number;
  readonly callingCodeDigits: string;
  readonly callingCodeCompleted: boolean;
  readonly numberTypeFilter: NumberTypeFilter | null;
  readonly strict: boolean;
}

export interface NumberTypeProfileRef {
  // Region the profile belongs to (regions.indexToKey index).
  regionIndex: number;
  // Priority-order position of the type within the region's numberTypes.
  numberTypeIndex: number;
  // Type profile inside the region's calling-code segment.
  numberTypeProfileId: number;
}

export interface NumberFormatRef extends NumberTypeProfileRef {
  // Format position under the region's calling code.
  formatIndex: number;
}

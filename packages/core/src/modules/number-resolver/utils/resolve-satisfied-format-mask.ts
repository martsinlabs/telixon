import { BinaryFilter, NumberTypeFilter } from '@telixon/core/models';
import { getSegmentSatisfiedFormatMask, Segment, walkSegmentSatisfiedFormats } from '@telixon/engine';

// What a satisfied-format read needs of a walk: where it ended, its digits, and whether filters could have stopped it early.
export interface SatisfiedFormatWalk {
  readonly endState: number;
  readonly nationalDigits: string;
  readonly regionFilter: BinaryFilter | null;
  readonly numberTypeFilter: NumberTypeFilter | null;
}

// The formats whose leading digits the walked national digits satisfy (bit = format position). An unfiltered walk ends where the digits end, which is one table read. A filter can stop a walk before its last digit, which sends the digits through the segment again.
export function resolveSatisfiedFormatMask(segment: Segment, walk: SatisfiedFormatWalk): number {
  return walk.regionFilter === null && walk.numberTypeFilter === null
    ? getSegmentSatisfiedFormatMask(segment, walk.endState)
    : walkSegmentSatisfiedFormats(segment, walk.nationalDigits);
}

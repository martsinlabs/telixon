import { getRegistry } from '@telixon/core/registry';
import { selectCompleteFormat, selectPartialFormat } from '@telixon/engine';

// International format position under the calling code, or -1: the complete match (= formatInternational) for `nationalLength` digits among the formats of `satisfiedFormatMask`, else the partial choice while typing.
export function selectInternationalFormatIndex(
  callingCodeIndex: number,
  satisfiedFormatMask: number,
  nationalLength: number,
  allowPartial: boolean,
): number {
  const formats = getRegistry().formatsOf(callingCodeIndex);

  const complete: number = selectCompleteFormat(formats, satisfiedFormatMask, nationalLength).international;
  if (complete !== -1) return complete;
  if (!allowPartial) return -1;

  return selectPartialFormat(formats, satisfiedFormatMask, nationalLength, satisfiedFormatMask).international;
}

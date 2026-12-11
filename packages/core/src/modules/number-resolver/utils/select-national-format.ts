import { getRegistry } from '@telixon/core/registry';
import { selectCompleteFormat, selectPartialFormat } from '@telixon/engine';

// National format position under the calling code within `formatMask`, or -1: the complete match (= formatNational) for `nationalLength` digits among the formats of `satisfiedFormatMask`, else the partial choice while typing among them, within their length bound, as Google AsYouTypeFormatter picks its template.
export function selectNationalFormatIndex(
  callingCodeIndex: number,
  satisfiedFormatMask: number,
  nationalLength: number,
  allowPartial: boolean,
  formatMask: number,
): number {
  const formats = getRegistry().formatsOf(callingCodeIndex);
  const admitted: number = satisfiedFormatMask & formatMask;

  const complete: number = selectCompleteFormat(formats, admitted, nationalLength).national;
  if (complete !== -1) return complete;
  if (!allowPartial) return -1;

  return selectPartialFormat(formats, admitted, nationalLength, admitted).national;
}

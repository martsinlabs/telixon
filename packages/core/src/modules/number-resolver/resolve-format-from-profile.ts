import { getRegistry } from '@telixon/core/registry';
import { Registry } from '@telixon/core/registry/models';
import { getRegionCallingCodeIndex, getTypeProfileFormatMask, selectPartialFormat } from '@telixon/engine';
import { NumberFormatRef, NumberTypeProfileRef } from './models';

// @internal The profile's format for `nationalLength` digits satisfying `satisfiedFormatMask`, within `formatMask`: the partial choice among the formats the profile's type can still use, as Google AsYouTypeFormatter picks its template.
export function resolveFormatFromProfile(
  profileRef: NumberTypeProfileRef,
  satisfiedFormatMask: number,
  nationalLength: number,
  formatMask: number,
): NumberFormatRef | null {
  const registry: Registry = getRegistry();

  // The profile lives in the segment of the region's calling code, where its format mask is read; the general description has a profile there like every concrete type.
  const callingCodeIndex: number = getRegionCallingCodeIndex(registry.metadata, profileRef.regionIndex);
  const segment = registry.segmentOf(callingCodeIndex);
  const formats = registry.formatsOf(callingCodeIndex);

  const formatIndex: number = selectPartialFormat(
    formats,
    satisfiedFormatMask & formatMask,
    nationalLength,
    getTypeProfileFormatMask(segment, profileRef.numberTypeProfileId) & formatMask,
  ).national;
  if (formatIndex === -1) return null;

  return {
    regionIndex: profileRef.regionIndex,
    numberTypeIndex: profileRef.numberTypeIndex,
    numberTypeProfileId: profileRef.numberTypeProfileId,
    formatIndex,
  };
}

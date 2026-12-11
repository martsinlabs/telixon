import { getRegistry } from '@telixon/core/registry';
import { requireRegion } from '@telixon/core/utils/require-region';
import {
  findRegionIndex,
  findRegionTypePosition,
  getRegionCallingCodeIndex,
  getRegionTypeExample,
  isFormatNationalPrefixOptional,
  NumberType,
  RegionCode,
  walkSegmentSatisfiedFormats,
} from '@telixon/engine';
import { EVERY_FORMAT_MASK } from '../number-resolver/utils/every-format-mask';
import { resolveTypeIds } from '../number-resolver/utils/resolve-type-ids';
import { selectNationalFormatIndex } from '../number-resolver/utils/select-national-format';

/** Whether a `(region, type)` number can be written without its national (trunk) prefix. Throws {@link CallingCodeNotInstalledError} when `region` is not installed. */
export function isNationalPrefixOptional(region: RegionCode, type: NumberType): boolean {
  const registry = getRegistry();
  const { metadata } = registry;

  const regionIndex: number = findRegionIndex(metadata, region);
  if (regionIndex === -1) return false;

  const callingCodeIndex: number = getRegionCallingCodeIndex(metadata, regionIndex);
  requireRegion(regionIndex);

  for (const typeId of resolveTypeIds(type)) {
    const typePosition: number = findRegionTypePosition(metadata, regionIndex, typeId);
    if (typePosition === -1) continue;
    const exampleNsn: string | undefined = getRegionTypeExample(metadata, regionIndex, typePosition);
    if (exampleNsn === undefined) continue;

    const formatPosition: number = selectNationalFormatIndex(
      callingCodeIndex,
      walkSegmentSatisfiedFormats(registry.segmentOf(callingCodeIndex), exampleNsn),
      exampleNsn.length,
      false,
      EVERY_FORMAT_MASK,
    );
    if (formatPosition < 0) continue;

    return isFormatNationalPrefixOptional(registry.formatsOf(callingCodeIndex), formatPosition);
  }

  return false;
}

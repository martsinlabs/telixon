import { getRegistry } from '@telixon/core/registry';
import { requireRegion } from '@telixon/core/utils/require-region';
import {
  findRegionIndex,
  findRegionTypePosition,
  Formats,
  getRegionCallingCodeIndex,
  getRegionTypeExample,
  hasInternationalFormats,
  NumberType,
  RegionCode,
  selectCompleteFormat,
  SelectedFormat,
  walkSegmentSatisfiedFormats,
} from '@telixon/engine';
import { resolveTypeIds } from '../number-resolver/utils/resolve-type-ids';
import { buildExamplePlaceholders, Placeholders } from './build-example-placeholders';

export type { Placeholders };

/** Example placeholder variants for `(region, type)`, or `null` when none exists. Throws {@link CallingCodeNotInstalledError} when `region` is not installed. */
export function getPlaceholders(region: RegionCode, type: NumberType): Placeholders | null {
  const registry = getRegistry();
  const { metadata } = registry;

  const regionIndex: number = findRegionIndex(metadata, region);
  if (regionIndex === -1) return null;

  const callingCodeIndex: number = getRegionCallingCodeIndex(metadata, regionIndex);
  requireRegion(regionIndex);
  const formats: Formats = registry.formatsOf(callingCodeIndex);

  for (const typeId of resolveTypeIds(type)) {
    const typePosition: number = findRegionTypePosition(metadata, regionIndex, typeId);
    if (typePosition === -1) continue;
    const exampleNsn: string | undefined = getRegionTypeExample(metadata, regionIndex, typePosition);
    if (exampleNsn === undefined) continue;

    const selected: SelectedFormat = selectCompleteFormat(
      formats,
      walkSegmentSatisfiedFormats(registry.segmentOf(callingCodeIndex), exampleNsn),
      exampleNsn.length,
    );
    // 'NA' as every international template marks a calling code written the same way everywhere.
    const internationalPosition: number = hasInternationalFormats(formats) ? selected.international : selected.national;

    const placeholders: Placeholders | null = buildExamplePlaceholders(
      exampleNsn,
      regionIndex,
      callingCodeIndex,
      selected.national,
      internationalPosition,
    );
    if (placeholders) return placeholders;
  }

  return null;
}

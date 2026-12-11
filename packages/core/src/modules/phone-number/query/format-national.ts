import { getRegistry } from '@telixon/core/registry';
import {
  findRegionIndex,
  formatNumber,
  getFormatNationalPrefixRule,
  getRegionNationalPrefix,
  INPUT_MASK_VARIANT,
  RegionCode,
} from '@telixon/engine';
import { buildFormattingContext } from '../../number-resolver/utils/build-formatting-context';
import { EVERY_FORMAT_MASK } from '../../number-resolver/utils/every-format-mask';
import { hasMaskVariant, pickFormatMask } from '../../number-resolver/utils/format-masks';
import { resolvePrimaryRegionIndex } from '../../number-resolver/utils/resolve-primary-region-index';
import { resolveSatisfiedFormatMask } from '../../number-resolver/utils/resolve-satisfied-format-mask';
import { selectNationalFormatIndex } from '../../number-resolver/utils/select-national-format';
import { ResolvedPhoneNumber } from '../models';
import { appendExtensionSuffix } from './format-extension-suffix';
import { getRegion } from './get-region';
import { isPossible } from './is-possible';

// NATIONAL format, or null until possible; national prefix only when the format has a prefix rule, from the resolved region (else the calling code's main region, like libphonenumber).
export function formatNational(resolved: ResolvedPhoneNumber): string | null {
  const base: string | null = formatNationalBase(resolved);
  return base === null ? null : appendExtensionSuffix(base, resolved);
}

function formatNationalBase(resolved: ResolvedPhoneNumber): string | null {
  const { nationalDigits, callingCodeIndex, callingCodeState, defaultRegionIndex } = resolved;
  if (!isPossible(resolved) || callingCodeIndex === -1) return null;

  const registry = getRegistry();
  const satisfiedFormatMask: number = resolveSatisfiedFormatMask(registry.segmentOf(callingCodeIndex), resolved);
  const formatPosition: number = selectNationalFormatIndex(
    callingCodeIndex,
    satisfiedFormatMask,
    nationalDigits.length,
    false,
    EVERY_FORMAT_MASK,
  );
  if (formatPosition < 0) return nationalDigits;

  const usePrefixMasks: boolean =
    getFormatNationalPrefixRule(registry.formatsOf(callingCodeIndex), formatPosition) !== undefined &&
    hasMaskVariant(callingCodeIndex, formatPosition, INPUT_MASK_VARIANT.NATIONAL_WITH_PREFIX);
  const variant: number = usePrefixMasks ? INPUT_MASK_VARIANT.NATIONAL_WITH_PREFIX : INPUT_MASK_VARIANT.NATIONAL;
  const mask: string | undefined = pickFormatMask(callingCodeIndex, formatPosition, variant, nationalDigits.length);
  if (mask === undefined) return nationalDigits;

  let nationalPrefix: string | undefined;
  if (usePrefixMasks) {
    const region: RegionCode | null = getRegion(resolved);
    const regionIndex: number =
      region !== null
        ? findRegionIndex(registry.metadata, region)
        : resolvePrimaryRegionIndex(callingCodeState, defaultRegionIndex);
    nationalPrefix = regionIndex >= 0 ? getRegionNationalPrefix(registry.metadata, regionIndex) : undefined;
  }

  return formatNumber(buildFormattingContext(mask, nationalDigits, registry.placeholders, nationalPrefix)).formatted;
}

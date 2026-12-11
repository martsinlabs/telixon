import { getRegistry } from '@telixon/core/registry';
import {
  formatNumber,
  FormattedNumber,
  FormattingContext,
  FormattingDirection,
  getNationalPrefixFormatMask,
  getRegionCallingCodeIndex,
  getRegionNationalPrefix,
  INPUT_MASK_VARIANT,
  NationalPrefixRules,
  RegionCode,
  Segment,
  walkSegmentSatisfiedFormats,
} from '@telixon/engine';
import { NumberResolverSnapshot, NumberTypeProfileRef } from '../../../number-resolver/models';
import { resolveFormatFromProfile } from '../../../number-resolver/resolve-format-from-profile';
import { buildFormattingContext } from '../../../number-resolver/utils/build-formatting-context';
import { EVERY_FORMAT_MASK } from '../../../number-resolver/utils/every-format-mask';
import { hasMaskVariant, pickFormatMask } from '../../../number-resolver/utils/format-masks';
import { isGeneralDescProfile } from '../../../number-resolver/utils/is-general-desc-profile';
import { resolvePrimaryRegionIndex } from '../../../number-resolver/utils/resolve-primary-region-index';
import { resolveRegionCodeOrFallback } from '../../../number-resolver/utils/resolve-region-code-or-fallback';
import { resolveSatisfiedFormatMask } from '../../../number-resolver/utils/resolve-satisfied-format-mask';
import { selectNationalFormatIndex } from '../../../number-resolver/utils/select-national-format';
import { NationalControllerState } from '../models';
import { buildDigitAlignment, DigitAlignment, renderedDigitsEqualTyped } from './digit-alignment';

export function resolveNationalControllerState(
  snapshot: NumberResolverSnapshot,
  profile: NumberTypeProfileRef | null,
  defaultRegionIndex: number,
  nationalPrefixTyped: boolean,
  typedDigits: string,
  displayDigits: string,
  typedCaretIndex: number,
  prefixRules: NationalPrefixRules | undefined,
  direction: FormattingDirection = 'forward',
): NationalControllerState {
  const registry = getRegistry();
  const caretIndex: number = Math.max(0, Math.min(typedCaretIndex, typedDigits.length));

  // Fallback (no matching format, e.g. just the national prefix) shows the typed digits directly.
  let formattedNationalNumber: string = typedDigits;
  let formattedNationalCaretIndex: number = caretIndex;
  let alignment: DigitAlignment | null = null;
  let region: RegionCode | null = null;
  let appliedFormatIndex: number | null = null;

  if (profile) {
    const regionIndex: number = profile.regionIndex;
    const callingCodeIndex: number = getRegionCallingCodeIndex(registry.metadata, regionIndex);

    // With the national prefix typed, only the formats Google keeps for a prefixed number may group the digits.
    const formatMask: number = nationalPrefixTyped
      ? getNationalPrefixFormatMask(registry.formatsOf(callingCodeIndex))
      : EVERY_FORMAT_MASK;

    // displayDigits drops parse-only digit-adding transforms, which keeps every shown digit a typed one. The walk's end state answers for them while they are the walked digits; a transform that changed them sends them through the segment.
    const segment: Segment = registry.segmentOf(callingCodeIndex);
    const satisfiedFormatMask: number =
      displayDigits === snapshot.nationalDigits
        ? resolveSatisfiedFormatMask(segment, snapshot)
        : walkSegmentSatisfiedFormats(segment, displayDigits);
    const formatRef = resolveFormatFromProfile(profile, satisfiedFormatMask, displayDigits.length, formatMask);

    if (snapshot.strict) {
      // Strict never leaves the preferred region: report it even when the digits resolve elsewhere (NANP shares a calling code).
      region = registry.regionIds[regionIndex] ?? null;
    } else {
      // A number only the general pattern accepts names no territory and reports the calling code's primary
      // region when the region filter admits it. A field without national digits keeps its own region.
      const primaryRegionIndex: number = resolvePrimaryRegionIndex(snapshot.callingCodeState, regionIndex);
      const reportsPrimaryRegion: boolean =
        snapshot.nationalDigits !== '' &&
        isGeneralDescProfile(registry.metadata, profile) &&
        (snapshot.regionFilter === null || snapshot.regionFilter[primaryRegionIndex] !== 0);
      region = resolveRegionCodeOrFallback(snapshot, reportsPrimaryRegion ? primaryRegionIndex : regionIndex);
    }

    // A parse-only transform adding digits, such as the area code 340 before a seven-digit Virgin Islands number,
    // leaves the typed digits a shorter number of their own, grouped by its own length the way Google groups it.
    const transformAddedDigits: boolean = snapshot.nationalDigits.length > displayDigits.length;

    // A transform-completed number is whole as typed, so only a format for its full length applies. Otherwise the profile's format, else the partial choice among the formats the digits satisfy, which lets a local number group while it is typed.
    const formatPosition: number = transformAddedDigits
      ? selectNationalFormatIndex(callingCodeIndex, satisfiedFormatMask, displayDigits.length, false, formatMask)
      : formatRef !== null
        ? formatRef.formatIndex
        : selectNationalFormatIndex(callingCodeIndex, satisfiedFormatMask, displayDigits.length, true, formatMask);

    if (formatPosition !== -1) {
      appliedFormatIndex = formatPosition;

      // Group whether or not the national prefix was typed (matching Google): prefix mask with it, plain national mask otherwise.
      const usePrefixMasks: boolean =
        nationalPrefixTyped &&
        hasMaskVariant(callingCodeIndex, formatPosition, INPUT_MASK_VARIANT.NATIONAL_WITH_PREFIX);
      const variant: number = usePrefixMasks ? INPUT_MASK_VARIANT.NATIONAL_WITH_PREFIX : INPUT_MASK_VARIANT.NATIONAL;
      const mask: string | undefined = pickFormatMask(callingCodeIndex, formatPosition, variant, displayDigits.length);

      if (mask !== undefined) {
        const nationalPrefix: string | undefined = usePrefixMasks
          ? getRegionNationalPrefix(registry.metadata, regionIndex)
          : undefined;

        const context: FormattingContext = buildFormattingContext(
          mask,
          displayDigits,
          registry.placeholders,
          nationalPrefix,
        );
        // The engine places the caret by a rendered digit count. While the rendered digits read as the typed ones, the typed caret is that count and one pass renders both; a rendering that hides or adds digits needs the alignment to convert it.
        const rendered: FormattedNumber = formatNumber(context, { rawCaretIndex: caretIndex, direction });
        formattedNationalNumber = rendered.formatted;
        if (renderedDigitsEqualTyped(rendered.formatted, typedDigits)) {
          formattedNationalCaretIndex = rendered.caretIndex;
        } else {
          alignment = buildDigitAlignment(typedDigits, context, prefixRules, direction);
          formattedNationalCaretIndex = formatNumber(context, {
            rawCaretIndex: alignment.renderedDigitCountByTypedBoundary[caretIndex]!,
            direction,
          }).caretIndex;
        }
      }
    }
  } else if (defaultRegionIndex !== -1) {
    region = registry.regionIds[defaultRegionIndex] ?? null;
  }

  return {
    region,
    pendingCallingCode: null,
    value: formattedNationalNumber,
    selectionStart: formattedNationalCaretIndex,
    selectionEnd: formattedNationalCaretIndex,
    snapshot,
    profileRef: profile,
    formatIndex: appliedFormatIndex,
    nationalPrefixPresent: nationalPrefixTyped,
    plusErased: false,
    pendingText: null,
    rawDigits: typedDigits,
    rawCaretIndex: caretIndex,
    alignment,
  };
}

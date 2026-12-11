import { getRegistry } from '@telixon/core/registry';
import { isRegionIndexInstalled } from '@telixon/core/utils/is-region-index-installed';
import {
  formatNumber,
  FormattingDirection,
  getCallingCodeDigits,
  getRegionCallingCodeIndex,
  INPUT_MASK_VARIANT,
  RegionCode,
} from '@telixon/engine';
import { NumberResolverSnapshot, NumberTypeProfileRef } from '../../../number-resolver/models';
import { buildFormattingContext } from '../../../number-resolver/utils/build-formatting-context';
import { hasMaskVariant, pickFormatMask } from '../../../number-resolver/utils/format-masks';
import { resolvePrimaryRegionIndex } from '../../../number-resolver/utils/resolve-primary-region-index';
import { resolveRegionCodeOrFallback } from '../../../number-resolver/utils/resolve-region-code-or-fallback';
import { resolveSatisfiedFormatMask } from '../../../number-resolver/utils/resolve-satisfied-format-mask';
import { selectInternationalFormatIndex } from '../../../number-resolver/utils/select-international-format';
import { CaretIndex, InputControllerState } from '../../models';
import { InternationalDisplayConfig } from '../models';

const DEFAULT_DISPLAY: InternationalDisplayConfig = { callingCodeInInput: true, plusPrefix: 'none' };

export function resolveInternationalControllerState(
  snapshot: NumberResolverSnapshot,
  caretIndex: CaretIndex,
  profile: NumberTypeProfileRef | null,
  display: InternationalDisplayConfig = DEFAULT_DISPLAY,
  direction: FormattingDirection = 'forward',
  plusErased: boolean = false,
  defaultRegionIndex: number = -1,
): InputControllerState {
  const registry = getRegistry();

  const callingCodeLength: number = snapshot.callingCodeDigits.length;
  const nationalCaretIndex: number = display.callingCodeInInput ? caretIndex - callingCodeLength : caretIndex;
  const caretInCallingCode: boolean = display.callingCodeInInput && nationalCaretIndex < 0;

  let formattedNationalNumber: string = snapshot.nationalDigits;
  let formattedNationalCaretIndex: number = caretInCallingCode ? 0 : nationalCaretIndex;
  let formatIndex: number | null = null;
  let region: RegionCode | null = null;

  // A completed calling code whose segment is not installed leaves the digits as typed. The state names the code the application has to install. Digits spelling no calling code yet answer from the default region's lengths, which the field waits for the same way.
  const pendingCallingCodeIndex: number =
    snapshot.pendingCallingCodeIndex !== -1
      ? snapshot.pendingCallingCodeIndex
      : snapshot.callingCodeState === -1 && defaultRegionIndex !== -1 && !isRegionIndexInstalled(defaultRegionIndex)
        ? getRegionCallingCodeIndex(registry.metadata, defaultRegionIndex)
        : -1;
  const pendingCallingCode: string | null =
    pendingCallingCodeIndex === -1 ? null : getCallingCodeDigits(registry.metadata, pendingCallingCodeIndex);

  if (profile) {
    const regionIndex: number = profile.regionIndex;
    const callingCodeIndex: number = getRegionCallingCodeIndex(registry.metadata, regionIndex);

    // Complete pattern wins (= formatInternational), else progressive partial grouping per keystroke.
    const selectedIndex: number = selectInternationalFormatIndex(
      callingCodeIndex,
      resolveSatisfiedFormatMask(registry.segmentOf(callingCodeIndex), snapshot),
      snapshot.nationalDigits.length,
      true,
    );

    if (selectedIndex >= 0) {
      formatIndex = selectedIndex;

      const variant: number = hasMaskVariant(callingCodeIndex, selectedIndex, INPUT_MASK_VARIANT.INTERNATIONAL)
        ? INPUT_MASK_VARIANT.INTERNATIONAL
        : INPUT_MASK_VARIANT.NATIONAL;
      const mask: string | undefined = pickFormatMask(
        callingCodeIndex,
        selectedIndex,
        variant,
        snapshot.nationalDigits.length,
      );

      if (mask !== undefined) {
        const { formatted, caretIndex: natCaretFormatted } = formatNumber(
          buildFormattingContext(mask, snapshot.nationalDigits, registry.placeholders),
          { caretIndex: caretInCallingCode ? 0 : nationalCaretIndex, direction },
        );

        formattedNationalNumber = formatted;

        if (!caretInCallingCode) {
          formattedNationalCaretIndex = natCaretFormatted;
        }
      }
    }

    if (snapshot.strict) {
      // Strict never leaves the preferred region: report it even when the digits resolve elsewhere (NANP shares a calling code).
      region = registry.regionIds[regionIndex] ?? null;
    } else {
      region = resolveRegionCodeOrFallback(snapshot, regionIndex);
    }
  } else if (snapshot.callingCodeState !== -1 && (snapshot.callingCodeCompleted || snapshot.nationalDigits === '')) {
    // A completed code or one still being typed reports its primary region. National digits under
    // an incomplete code mean the walk died mid-code, and a dead prefix resolves to no region.
    const primaryRegionIndex: number = resolvePrimaryRegionIndex(snapshot.callingCodeState, -1);

    region = registry.regionIds[primaryRegionIndex] ?? null;
  } else if (snapshot.callingCodeDigits === '' && snapshot.nationalDigits === '') {
    // A field with no digits reports the configured default region, matching the seeded modes.
    region = registry.regionIds[defaultRegionIndex] ?? null;
  }

  let value: string;
  let finalCaret: CaretIndex;

  if (display.callingCodeInInput) {
    const plusShown: boolean = display.plusPrefix === 'fixed' || (display.plusPrefix === 'erasable' && !plusErased);
    const plusPrefix: string = plusShown ? '+' : '';
    const plusOffset: number = plusPrefix.length;
    const separator: string = snapshot.callingCodeCompleted ? ' ' : '';
    const separatorOffset: number = separator.length;

    value = `${plusPrefix}${snapshot.callingCodeDigits}${separator}${formattedNationalNumber}`;
    finalCaret = caretInCallingCode
      ? plusOffset + caretIndex
      : plusOffset + callingCodeLength + separatorOffset + formattedNationalCaretIndex;
  } else {
    value = formattedNationalNumber;
    finalCaret = formattedNationalCaretIndex;
  }

  return {
    value,
    region,
    pendingCallingCode,
    selectionStart: finalCaret,
    selectionEnd: finalCaret,
    snapshot,
    profileRef: profile,
    formatIndex,
    nationalPrefixPresent: false,
    plusErased,
    pendingText: null,
  };
}

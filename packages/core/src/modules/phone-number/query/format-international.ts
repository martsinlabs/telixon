import { getRegistry } from '@telixon/core/registry';
import { formatNumber, INPUT_MASK_VARIANT } from '@telixon/engine';
import { buildFormattingContext } from '../../number-resolver/utils/build-formatting-context';
import { pickFormatMask } from '../../number-resolver/utils/format-masks';
import { resolveSatisfiedFormatMask } from '../../number-resolver/utils/resolve-satisfied-format-mask';
import { selectInternationalFormatIndex } from '../../number-resolver/utils/select-international-format';
import { ResolvedPhoneNumber } from '../models';
import { appendExtensionSuffix } from './format-extension-suffix';
import { isPossible } from './is-possible';

// INTERNATIONAL format without the extension suffix; formatRfc3966 builds its URI from this base.
export function formatInternationalBase(resolved: ResolvedPhoneNumber): string | null {
  const { nationalDigits, callingCode, callingCodeIndex } = resolved;
  if (!isPossible(resolved) || callingCodeIndex === -1) return null;

  const registry = getRegistry();
  const satisfiedFormatMask: number = resolveSatisfiedFormatMask(registry.segmentOf(callingCodeIndex), resolved);
  const formatPosition: number = selectInternationalFormatIndex(
    callingCodeIndex,
    satisfiedFormatMask,
    nationalDigits.length,
    false,
  );
  const mask: string | undefined =
    formatPosition >= 0
      ? pickFormatMask(callingCodeIndex, formatPosition, INPUT_MASK_VARIANT.INTERNATIONAL, nationalDigits.length)
      : undefined;

  if (mask === undefined) return `+${callingCode} ${nationalDigits}`;

  const formatted: string = formatNumber(buildFormattingContext(mask, nationalDigits, registry.placeholders)).formatted;
  return `+${callingCode} ${formatted}`;
}

// INTERNATIONAL format, or null until possible. Groups via the engine per-length mask, like the controller.
export function formatInternational(resolved: ResolvedPhoneNumber): string | null {
  const base: string | null = formatInternationalBase(resolved);
  return base === null ? null : appendExtensionSuffix(base, resolved);
}

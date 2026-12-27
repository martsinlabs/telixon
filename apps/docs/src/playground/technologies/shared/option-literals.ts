import { quote, stringList, type LiteralEntry } from '../../code';
import type { PlaygroundConfig } from '../../models';

/** Which optional entries a technology's options carry. */
export interface OptionLiteralParts {
  readonly initialValue: boolean;
  readonly history: boolean;
  readonly placeholder: boolean;
}

/** The `display` option of an international field as a literal. */
export function displayLiteral(config: PlaygroundConfig): string {
  return config.callingCodeInInput
    ? `{ callingCodeInInput: true, plusPrefix: ${quote(config.plusPrefix)} }`
    : '{ callingCodeInInput: false }';
}

/**
 * The entries of a `createPhoneInput` options literal, in the order the generated files write them.
 * The same rule as {@link fieldOptions} applies, where an option at its default stays out.
 */
export function optionEntries(config: PlaygroundConfig, parts: OptionLiteralParts): readonly LiteralEntry[] {
  const entries: LiteralEntry[] = [
    ['mode', quote(config.mode)],
    ['defaultRegion', quote(config.defaultRegion)],
  ];
  if (config.mode === 'international') entries.push(['display', displayLiteral(config)]);
  if (config.strict) entries.push(['strict', 'true']);
  if (parts.initialValue && config.initialValue !== '') entries.push(['initialValue', quote(config.initialValue)]);
  if (parts.history && config.maxHistorySize !== null) entries.push(['maxHistorySize', String(config.maxHistorySize)]);
  if (config.regionFilter !== null) entries.push(['regionFilter', stringList(config.regionFilter)]);
  if (config.numberTypeFilter !== null) entries.push(['numberTypeFilter', stringList(config.numberTypeFilter)]);
  if (parts.placeholder && config.placeholderNumberType !== null) {
    entries.push(['placeholderNumberType', quote(config.placeholderNumberType)]);
  }
  return entries;
}

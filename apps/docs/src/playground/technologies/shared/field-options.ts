import type { TelixonPhoneFieldOptions } from '@telixon/web-components';
import type { PhoneInputOptions } from '@telixon/web-sdk';
import type { PlaygroundConfig } from '../../models';

/**
 * The options of `createPhoneInput` the configuration stands for, without the element and the
 * initial value, which is the shape the web components and the Angular directives take. Every
 * option stays out while it holds its default. The object then matches the generated code.
 */
export function fieldOptions(config: PlaygroundConfig): TelixonPhoneFieldOptions {
  const shared = {
    ...(config.strict ? { strict: true } : {}),
    ...(config.maxHistorySize === null ? {} : { maxHistorySize: config.maxHistorySize }),
    ...(config.regionFilter === null ? {} : { regionFilter: config.regionFilter }),
    ...(config.numberTypeFilter === null ? {} : { numberTypeFilter: config.numberTypeFilter }),
    ...(config.placeholderNumberType === null ? {} : { placeholderNumberType: config.placeholderNumberType }),
  };
  if (config.mode === 'national') return { mode: 'national', defaultRegion: config.defaultRegion, ...shared };
  if (config.callingCodeInInput) {
    return {
      mode: 'international',
      defaultRegion: config.defaultRegion,
      display: { callingCodeInInput: true, plusPrefix: config.plusPrefix },
      ...shared,
    };
  }
  return {
    mode: 'international',
    defaultRegion: config.defaultRegion,
    display: { callingCodeInInput: false },
    ...shared,
  };
}

/** The options of `createPhoneInput` for an element, the field options plus the input and the initial value. */
export function phoneInputOptions(config: PlaygroundConfig, input: HTMLInputElement): PhoneInputOptions {
  return {
    ...fieldOptions(config),
    ...(config.initialValue === '' ? {} : { initialValue: config.initialValue }),
    input,
  };
}

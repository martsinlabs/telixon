import type { TelixonPhoneInputOptions } from '@telixon/angular';
import type { RegionCode } from '@telixon/core';

/** The form API the field binds to. Each one is a component of its own. */
export type FormApi = 'reactive' | 'template' | 'signal';

/** The options of the directive, as the playground hands them over. */
export type PhoneOptions = TelixonPhoneInputOptions;

/**
 * The inputs of the region picker, spelled out in full, since a bound input cannot fall back to its
 * default. `locale` alone stays `null` for the application's `LOCALE_ID`. The playground declares
 * the same shape.
 */
export interface PickerSettings {
  readonly prioritize: readonly RegionCode[];
  readonly sort: 'alphabetical' | 'callingCode';
  readonly locale: string | null;
  readonly triggerLabel: string;
  readonly searchLabel: string;
  readonly emptyText: string;
  readonly autoFocus: boolean;
}

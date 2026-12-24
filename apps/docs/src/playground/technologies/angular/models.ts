import type { RegionCode } from '@telixon/core';
import type { TelixonPhoneFieldOptions } from '@telixon/web-components';
import type { AngularFormApi, RegionSort } from '../../models';

/**
 * The inputs of the Angular region picker, spelled out in full. A bound input cannot fall back to
 * its default. The host fills the defaults in. `locale` alone stays `null` for the application's
 * `LOCALE_ID`. The demo application declares the same shape.
 */
export interface AngularPickerSettings {
  readonly prioritize: readonly RegionCode[];
  readonly sort: RegionSort;
  readonly locale: string | null;
  readonly triggerLabel: string;
  readonly searchLabel: string;
  readonly emptyText: string;
  readonly autoFocus: boolean;
}

/** The properties of the demo element, each one an input of the demo component. */
export interface AngularDemoProperties {
  readonly options: TelixonPhoneFieldOptions;
  readonly formApi: AngularFormApi;
  readonly picker: AngularPickerSettings | null;
  readonly required: boolean;
  readonly disabled: boolean;
  readonly readonly: boolean;
  readonly initialValue: string | null;
}

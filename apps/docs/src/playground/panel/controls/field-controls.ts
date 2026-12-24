import type { NumberType, RegionCode } from '@telixon/core';
import { REGION_CODES, getCallingCodeForRegion } from '@telixon/core';
import { isFilterableNumberType } from '../../config';
import { FILTERABLE_NUMBER_TYPES } from '../../constants';
import type {
  ChoiceControl,
  PanelOption,
  PlaygroundConfig,
  SelectControl,
  TextControl,
  ToggleControl,
} from '../../models';

const international = (config: PlaygroundConfig): boolean => config.mode === 'international';

export const modeControl: ChoiceControl = {
  kind: 'choice',
  id: 'mode',
  label: 'Mode',
  options: [
    { value: 'national', label: 'national' },
    { value: 'international', label: 'international' },
  ],
  read: (config: PlaygroundConfig): string => config.mode,
  write: (config: PlaygroundConfig, value: string): PlaygroundConfig => ({
    ...config,
    mode: value === 'national' ? 'national' : 'international',
  }),
};

// The panel is English, as the rest of the page is.
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

const regionOptions: readonly PanelOption[] = REGION_CODES.map((region: RegionCode): PanelOption => ({
  value: region,
  label: `${region} ${regionNames.of(region) ?? ''} (+${getCallingCodeForRegion(region)})`,
}));

/** Under a region filter the field can only seed from a filtered region, which is all the select offers. */
export const defaultRegionControl: SelectControl = {
  kind: 'select',
  id: 'default-region',
  label: 'Default region',
  options: (config: PlaygroundConfig): readonly PanelOption[] => {
    const filter: readonly RegionCode[] | null = config.regionFilter;
    if (filter === null) return regionOptions;
    return regionOptions.filter((option: PanelOption): boolean =>
      filter.some((region: RegionCode): boolean => region === option.value),
    );
  },
  read: (config: PlaygroundConfig): string => config.defaultRegion,
  write: (config: PlaygroundConfig, value: string): PlaygroundConfig => {
    const region: RegionCode | undefined = REGION_CODES.find((code: RegionCode): boolean => code === value);
    return region === undefined ? config : { ...config, defaultRegion: region };
  },
};

export const callingCodeInInputControl: ToggleControl = {
  kind: 'toggle',
  id: 'calling-code-in-input',
  label: 'calling code in input',
  enabled: international,
  read: (config: PlaygroundConfig): boolean => config.callingCodeInInput,
  write: (config: PlaygroundConfig, checked: boolean): PlaygroundConfig => ({ ...config, callingCodeInInput: checked }),
};

export const plusPrefixControl: ChoiceControl = {
  kind: 'choice',
  id: 'plus-prefix',
  label: 'Plus prefix',
  enabled: (config: PlaygroundConfig): boolean => international(config) && config.callingCodeInInput,
  options: [
    { value: 'none', label: 'none' },
    { value: 'fixed', label: 'fixed' },
    { value: 'erasable', label: 'erasable' },
  ],
  read: (config: PlaygroundConfig): string => config.plusPrefix,
  write: (config: PlaygroundConfig, value: string): PlaygroundConfig => ({
    ...config,
    plusPrefix: value === 'fixed' || value === 'erasable' ? value : 'none',
  }),
};

export const strictControl: ToggleControl = {
  kind: 'toggle',
  id: 'strict',
  label: 'strict',
  read: (config: PlaygroundConfig): boolean => config.strict,
  write: (config: PlaygroundConfig, checked: boolean): PlaygroundConfig => ({ ...config, strict: checked }),
};

export const initialValueControl: TextControl = {
  kind: 'text',
  id: 'initial-value',
  label: 'Initial value',
  placeholder: '+1 415 555 0132',
  mono: true,
  read: (config: PlaygroundConfig): string => config.initialValue,
  write: (config: PlaygroundConfig, raw: string): PlaygroundConfig => ({ ...config, initialValue: raw.trim() }),
};

export const maxHistorySizeControl: TextControl = {
  kind: 'text',
  id: 'max-history-size',
  label: 'History size',
  placeholder: 'default',
  mono: true,
  read: (config: PlaygroundConfig): string => (config.maxHistorySize === null ? '' : String(config.maxHistorySize)),
  write: (config: PlaygroundConfig, raw: string): PlaygroundConfig => {
    const size = Number(raw.trim());
    return { ...config, maxHistorySize: Number.isInteger(size) && size > 0 ? size : null };
  },
};

const DEFAULT_PLACEHOLDER_OPTION: PanelOption = { value: '', label: 'default' };

const placeholderNumberTypeOptions: readonly PanelOption[] = [
  DEFAULT_PLACEHOLDER_OPTION,
  ...FILTERABLE_NUMBER_TYPES.map((type: NumberType): PanelOption => ({ value: type, label: type })),
];

export const placeholderNumberTypeControl: SelectControl = {
  kind: 'select',
  id: 'placeholder-number-type',
  label: 'Placeholder number type',
  options: (): readonly PanelOption[] => placeholderNumberTypeOptions,
  read: (config: PlaygroundConfig): string => config.placeholderNumberType ?? '',
  write: (config: PlaygroundConfig, value: string): PlaygroundConfig => ({
    ...config,
    placeholderNumberType: isFilterableNumberType(value) ? value : null,
  }),
};

import { parseRegionList } from '../../config';
import { PICKER_EMPTY_TEXT, PICKER_SEARCH_LABEL, PICKER_TRIGGER_LABEL } from '../../constants';
import type { ChoiceControl, PlaygroundConfig, TextControl, ToggleControl } from '../../models';

const pickerShown = (config: PlaygroundConfig): boolean => config.picker;

export const pickerControl: ToggleControl = {
  kind: 'toggle',
  id: 'picker',
  label: 'region picker',
  read: (config: PlaygroundConfig): boolean => config.picker,
  write: (config: PlaygroundConfig, checked: boolean): PlaygroundConfig => ({ ...config, picker: checked }),
};

export const prioritizeControl: TextControl = {
  kind: 'text',
  id: 'prioritize',
  label: 'Prioritize',
  placeholder: 'US, CA, GB',
  mono: true,
  enabled: pickerShown,
  read: (config: PlaygroundConfig): string => config.prioritize.join(', '),
  write: (config: PlaygroundConfig, raw: string): PlaygroundConfig => ({ ...config, prioritize: parseRegionList(raw) }),
};

export const sortControl: ChoiceControl = {
  kind: 'choice',
  id: 'sort',
  label: 'Sort',
  enabled: pickerShown,
  options: [
    { value: 'alphabetical', label: 'alphabetical' },
    { value: 'callingCode', label: 'calling code' },
  ],
  read: (config: PlaygroundConfig): string => config.sort,
  write: (config: PlaygroundConfig, value: string): PlaygroundConfig => ({
    ...config,
    sort: value === 'callingCode' ? 'callingCode' : 'alphabetical',
  }),
};

export const localeControl: TextControl = {
  kind: 'text',
  id: 'locale',
  label: 'Locale',
  placeholder: 'browser default',
  mono: true,
  enabled: pickerShown,
  read: (config: PlaygroundConfig): string => config.locale,
  write: (config: PlaygroundConfig, raw: string): PlaygroundConfig => ({ ...config, locale: raw.trim() }),
};

export const triggerLabelControl: TextControl = {
  kind: 'text',
  id: 'trigger-label',
  label: 'Trigger label',
  placeholder: PICKER_TRIGGER_LABEL,
  mono: false,
  enabled: pickerShown,
  read: (config: PlaygroundConfig): string => config.triggerLabel,
  write: (config: PlaygroundConfig, raw: string): PlaygroundConfig => ({ ...config, triggerLabel: raw.trim() }),
};

export const searchLabelControl: TextControl = {
  kind: 'text',
  id: 'search-label',
  label: 'Search label',
  placeholder: PICKER_SEARCH_LABEL,
  mono: false,
  enabled: pickerShown,
  read: (config: PlaygroundConfig): string => config.searchLabel,
  write: (config: PlaygroundConfig, raw: string): PlaygroundConfig => ({ ...config, searchLabel: raw.trim() }),
};

export const emptyTextControl: TextControl = {
  kind: 'text',
  id: 'empty-text',
  label: 'Empty text',
  placeholder: PICKER_EMPTY_TEXT,
  mono: false,
  enabled: pickerShown,
  read: (config: PlaygroundConfig): string => config.emptyText,
  write: (config: PlaygroundConfig, raw: string): PlaygroundConfig => ({ ...config, emptyText: raw.trim() }),
};

export const autoFocusControl: ToggleControl = {
  kind: 'toggle',
  id: 'auto-focus',
  label: 'focus the search on open',
  enabled: pickerShown,
  read: (config: PlaygroundConfig): boolean => config.autoFocus,
  write: (config: PlaygroundConfig, checked: boolean): PlaygroundConfig => ({ ...config, autoFocus: checked }),
};

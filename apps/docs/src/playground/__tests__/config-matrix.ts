import { DEFAULT_CONFIG } from '../constants';
import type { PlaygroundConfig } from '../models';

/** A setup touching every option at once. */
export const RICH_CONFIG: PlaygroundConfig = {
  ...DEFAULT_CONFIG,
  mode: 'international',
  defaultRegion: 'GB',
  callingCodeInInput: false,
  strict: true,
  regionFilter: ['GB', 'US', 'CA'],
  numberTypeFilter: ['MOBILE', 'FIXED_LINE'],
  placeholderNumberType: 'MOBILE',
  initialValue: '20 7946 0958',
  maxHistorySize: 50,
  picker: true,
  prioritize: ['GB', 'US'],
  sort: 'callingCode',
  locale: 'en-GB',
  triggerLabel: 'Pick a region',
  searchLabel: 'Find a region',
  emptyText: 'Nothing here',
  autoFocus: false,
  autoPlaceholder: false,
  required: true,
  disabled: true,
  readonly: true,
  formApi: 'signal',
};

/** The generators run through the defaults, every mode and display, the picker off, and the rich setup. */
export const CONFIG_MATRIX: readonly PlaygroundConfig[] = [
  DEFAULT_CONFIG,
  { ...DEFAULT_CONFIG, mode: 'national' },
  { ...DEFAULT_CONFIG, callingCodeInInput: false },
  { ...DEFAULT_CONFIG, plusPrefix: 'fixed' },
  { ...DEFAULT_CONFIG, plusPrefix: 'erasable', regionFilter: ['US', 'CA'] },
  { ...DEFAULT_CONFIG, picker: false },
  { ...DEFAULT_CONFIG, picker: false, initialValue: '4155550132', numberTypeFilter: ['MOBILE'] },
  { ...DEFAULT_CONFIG, formApi: 'template', required: true },
  { ...DEFAULT_CONFIG, formApi: 'template', disabled: true, initialValue: '+1 415 555 0132' },
  { ...DEFAULT_CONFIG, formApi: 'signal' },
  { ...DEFAULT_CONFIG, formApi: 'reactive', disabled: true, required: true },
  RICH_CONFIG,
  { ...RICH_CONFIG, formApi: 'reactive' },
  { ...RICH_CONFIG, formApi: 'template' },
  { ...RICH_CONFIG, picker: false, callingCodeInInput: true, plusPrefix: 'fixed' },
];

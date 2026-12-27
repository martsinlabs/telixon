import type { PlaygroundConfig } from '../models';

/** The setup a fresh visit shows. A URL carries only what differs from it. */
export const DEFAULT_CONFIG: PlaygroundConfig = Object.freeze({
  technology: 'web-sdk',
  mode: 'international',
  defaultRegion: 'US',
  callingCodeInInput: true,
  plusPrefix: 'none',
  strict: false,
  regionFilter: null,
  numberTypeFilter: null,
  placeholderNumberType: null,
  initialValue: '',
  maxHistorySize: null,
  picker: true,
  prioritize: [],
  sort: 'alphabetical',
  locale: '',
  triggerLabel: '',
  searchLabel: '',
  emptyText: '',
  autoFocus: true,
  autoPlaceholder: true,
  required: false,
  disabled: false,
  readonly: false,
  formApi: 'reactive',
});

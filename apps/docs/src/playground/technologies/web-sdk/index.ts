import type { TechnologyModule } from '../../models';
import {
  autoFocusControl,
  callingCodeInInputControl,
  defaultRegionControl,
  initialValueControl,
  localeControl,
  maxHistorySizeControl,
  modeControl,
  numberTypeFilterControl,
  pickerControl,
  placeholderNumberTypeControl,
  plusPrefixControl,
  prioritizeControl,
  regionFilterControl,
  sortControl,
  strictControl,
} from '../../panel';
import { webSdkFiles } from './files';
import { mountWebSdkField } from './mount';

/** The `@telixon/web-sdk` tab, the phone input with the headless region picker attached to hand-written markup. */
export const webSdkTechnology: TechnologyModule = {
  id: 'web-sdk',
  label: 'Web SDK',
  install: { command: 'npm install @telixon/core @telixon/web-sdk', docsPath: '/web-sdk/#install' },
  keys: [
    'mode',
    'defaultRegion',
    'callingCodeInInput',
    'plusPrefix',
    'strict',
    'initialValue',
    'maxHistorySize',
    'regionFilter',
    'numberTypeFilter',
    'placeholderNumberType',
    'picker',
    'prioritize',
    'sort',
    'locale',
    'autoFocus',
  ],
  scriptLanguages: ['typescript', 'javascript'],
  panel: [
    { legend: 'Field', controls: [modeControl, defaultRegionControl] },
    { legend: 'Display', controls: [callingCodeInInputControl, plusPrefixControl] },
    {
      legend: 'Options',
      controls: [strictControl, initialValueControl, maxHistorySizeControl, placeholderNumberTypeControl],
    },
    { legend: 'Filters', controls: [regionFilterControl, numberTypeFilterControl] },
    {
      legend: 'Region picker',
      controls: [pickerControl, prioritizeControl, sortControl, localeControl, autoFocusControl],
    },
  ],
  files: webSdkFiles,
  mount: mountWebSdkField,
};

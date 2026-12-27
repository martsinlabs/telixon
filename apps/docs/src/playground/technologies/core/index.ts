import type { TechnologyModule } from '../../models';
import {
  callingCodeInInputControl,
  defaultRegionControl,
  initialValueControl,
  maxHistorySizeControl,
  modeControl,
  numberTypeFilterControl,
  plusPrefixControl,
  regionFilterControl,
  strictControl,
} from '../../panel';
import { coreFiles } from './files';
import { mountCoreField } from './mount';

/** The `@telixon/core` tab, a controller wired to a plain input by hand, with a native region select. */
export const coreTechnology: TechnologyModule = {
  id: 'core',
  label: 'Core',
  install: { command: 'npm install @telixon/core', docsPath: '/core/#install' },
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
  ],
  scriptLanguages: ['typescript', 'javascript'],
  panel: [
    { legend: 'Controller', controls: [modeControl, defaultRegionControl] },
    { legend: 'Display', controls: [callingCodeInInputControl, plusPrefixControl] },
    { legend: 'Config', controls: [strictControl, initialValueControl, maxHistorySizeControl] },
    { legend: 'Filters', controls: [regionFilterControl, numberTypeFilterControl] },
  ],
  files: coreFiles,
  mount: mountCoreField,
};

import type { NumberType } from '@telixon/core';
import { parseRegionList, snapRegionToFilter } from '../../config';
import type { NumberTypesControl, PlaygroundConfig, TextControl } from '../../models';

export const regionFilterControl: TextControl = {
  kind: 'text',
  id: 'region-filter',
  label: 'Regions',
  placeholder: 'US, CA',
  mono: true,
  read: (config: PlaygroundConfig): string => config.regionFilter?.join(', ') ?? '',
  write: (config: PlaygroundConfig, raw: string): PlaygroundConfig => {
    const regions = parseRegionList(raw);
    return snapRegionToFilter({ ...config, regionFilter: regions.length === 0 ? null : regions });
  },
};

export const numberTypeFilterControl: NumberTypesControl = {
  kind: 'number-types',
  id: 'number-type-filter',
  label: 'Number types',
  read: (config: PlaygroundConfig): readonly NumberType[] | null => config.numberTypeFilter,
  write: (config: PlaygroundConfig, types: readonly NumberType[] | null): PlaygroundConfig => ({
    ...config,
    numberTypeFilter: types,
  }),
};

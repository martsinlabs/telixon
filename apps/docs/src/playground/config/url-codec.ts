import { DEFAULT_CONFIG } from '../constants';
import type { ConfigKey, PlaygroundConfig } from '../models';
import { isFilterableNumberType } from './is-number-type';
import { isRegionCode } from './is-region-code';
import { parseNumberTypeList } from './parse-number-type-list';
import { parseRegionList } from './parse-region-list';
import { snapRegionToFilter } from './snap-region-to-filter';

/**
 * One query parameter. `parse` applies a present value to the configuration, while `serialize`
 * gives the value to write, or `null` while the field holds its default or does not apply.
 */
interface QueryField {
  readonly key: ConfigKey;
  readonly param: string;
  parse(value: string, config: PlaygroundConfig): PlaygroundConfig;
  serialize(config: PlaygroundConfig): string | null;
}

const TRUE = 'true';
const FALSE = 'false';

function readBoolean(value: string, fallback: boolean): boolean {
  if (value === TRUE) return true;
  if (value === FALSE) return false;
  return fallback;
}

/** A boolean written only while it differs from the default. */
function booleanField<K extends ConfigKey>(
  key: K,
  param: string,
  applies: (config: PlaygroundConfig) => boolean = (): boolean => true,
): QueryField {
  const fallback: PlaygroundConfig[K] = DEFAULT_CONFIG[key];
  if (typeof fallback !== 'boolean') throw new TypeError(`${key} is not a boolean field.`);
  return {
    key,
    param,
    parse: (value: string, config: PlaygroundConfig): PlaygroundConfig => ({
      ...config,
      [key]: readBoolean(value, fallback),
    }),
    serialize: (config: PlaygroundConfig): string | null => {
      const current: PlaygroundConfig[K] = config[key];
      return applies(config) && current !== fallback ? String(current) : null;
    },
  };
}

/** A free text written only while it is not empty. */
function textField<K extends ConfigKey>(key: K, param: string): QueryField {
  if (typeof DEFAULT_CONFIG[key] !== 'string') throw new TypeError(`${key} is not a text field.`);
  return {
    key,
    param,
    parse: (value: string, config: PlaygroundConfig): PlaygroundConfig => ({ ...config, [key]: value }),
    serialize: (config: PlaygroundConfig): string | null => {
      const current: PlaygroundConfig[K] = config[key];
      return current === '' ? null : String(current);
    },
  };
}

const international = (config: PlaygroundConfig): boolean => config.mode === 'international';
const callingCodeShown = (config: PlaygroundConfig): boolean => international(config) && config.callingCodeInInput;
const pickerShown = (config: PlaygroundConfig): boolean => config.picker;

/** The parameters in URL order. The first six keep the names the playground has carried since it opened. */
const QUERY_FIELDS: readonly QueryField[] = [
  {
    key: 'technology',
    param: 'tech',
    parse: (value, config) =>
      value === 'core' || value === 'web-sdk' || value === 'web-components' || value === 'angular'
        ? { ...config, technology: value }
        : config,
    serialize: (config) => config.technology,
  },
  {
    key: 'mode',
    param: 'mode',
    parse: (value, config) => (value === 'national' ? { ...config, mode: 'national' } : config),
    serialize: (config) => (config.mode === DEFAULT_CONFIG.mode ? null : config.mode),
  },
  {
    key: 'defaultRegion',
    param: 'region',
    parse: (value, config) => (isRegionCode(value) ? { ...config, defaultRegion: value } : config),
    serialize: (config) => (config.defaultRegion === DEFAULT_CONFIG.defaultRegion ? null : config.defaultRegion),
  },
  booleanField('callingCodeInInput', 'cc', international),
  {
    key: 'plusPrefix',
    param: 'plus',
    parse: (value, config) =>
      value === 'none' || value === 'fixed' || value === 'erasable' ? { ...config, plusPrefix: value } : config,
    serialize: (config) =>
      callingCodeShown(config) && config.plusPrefix !== DEFAULT_CONFIG.plusPrefix ? config.plusPrefix : null,
  },
  {
    key: 'regionFilter',
    param: 'regions',
    parse: (value, config) => {
      const regions = parseRegionList(value);
      return { ...config, regionFilter: regions.length === 0 ? null : regions };
    },
    serialize: (config) => config.regionFilter?.join(',') ?? null,
  },
  {
    key: 'numberTypeFilter',
    param: 'types',
    parse: (value, config) => {
      const types = parseNumberTypeList(value);
      return { ...config, numberTypeFilter: types.length === 0 ? null : types };
    },
    serialize: (config) => config.numberTypeFilter?.join(',') ?? null,
  },
  booleanField('strict', 'strict'),
  {
    key: 'placeholderNumberType',
    param: 'placeholder',
    parse: (value, config) => (isFilterableNumberType(value) ? { ...config, placeholderNumberType: value } : config),
    serialize: (config) => config.placeholderNumberType,
  },
  textField('initialValue', 'value'),
  {
    key: 'maxHistorySize',
    param: 'history',
    parse: (value, config) => {
      const size = Number(value);
      return Number.isInteger(size) && size > 0 ? { ...config, maxHistorySize: size } : config;
    },
    serialize: (config) => (config.maxHistorySize === null ? null : String(config.maxHistorySize)),
  },
  booleanField('picker', 'picker'),
  {
    key: 'prioritize',
    param: 'prioritize',
    parse: (value, config) => ({ ...config, prioritize: parseRegionList(value) }),
    serialize: (config) => (pickerShown(config) && config.prioritize.length > 0 ? config.prioritize.join(',') : null),
  },
  {
    key: 'sort',
    param: 'sort',
    parse: (value, config) => (value === 'callingCode' ? { ...config, sort: 'callingCode' } : config),
    serialize: (config) => (pickerShown(config) && config.sort !== DEFAULT_CONFIG.sort ? config.sort : null),
  },
  textField('locale', 'locale'),
  textField('triggerLabel', 'triggerLabel'),
  textField('searchLabel', 'searchLabel'),
  textField('emptyText', 'emptyText'),
  booleanField('autoFocus', 'autoFocus', pickerShown),
  booleanField('autoPlaceholder', 'autoPlaceholder'),
  booleanField('required', 'required'),
  booleanField('disabled', 'disabled'),
  booleanField('readonly', 'readonly'),
  {
    key: 'formApi',
    param: 'form',
    parse: (value, config) =>
      value === 'reactive' || value === 'template' || value === 'signal' ? { ...config, formApi: value } : config,
    serialize: (config) => (config.formApi === DEFAULT_CONFIG.formApi ? null : config.formApi),
  },
];

/** The configuration a query stands for. Unknown values fall back to the defaults. */
export function readConfig(params: URLSearchParams): PlaygroundConfig {
  let config: PlaygroundConfig = DEFAULT_CONFIG;
  for (const field of QUERY_FIELDS) {
    const value: string | null = params.get(field.param);
    if (value !== null) config = field.parse(value, config);
  }
  return snapRegionToFilter(config);
}

/** The query for a configuration, holding the given keys alone and only where they differ from the defaults. */
export function writeConfig(config: PlaygroundConfig, keys: readonly ConfigKey[]): URLSearchParams {
  const params = new URLSearchParams();
  for (const field of QUERY_FIELDS) {
    if (field.key !== 'technology' && !keys.includes(field.key)) continue;
    const value: string | null = field.serialize(config);
    if (value !== null) params.set(field.param, value);
  }
  return params;
}

import { describe, expect, it } from 'vitest';
import { readConfig, writeConfig } from '../config';
import { DEFAULT_CONFIG } from '../constants';
import type { ConfigKey, PlaygroundConfig } from '../models';
import { TECHNOLOGIES, technologyById } from '../technologies';
import { RICH_CONFIG } from './config-matrix';

/** The configuration with every key outside `keys` back at its default. */
function restrictedTo(config: PlaygroundConfig, keys: readonly ConfigKey[]): PlaygroundConfig {
  let restricted: PlaygroundConfig = { ...DEFAULT_CONFIG, technology: config.technology };
  for (const key of keys) restricted = { ...restricted, [key]: config[key] };
  return restricted;
}

describe('the URL codec', () => {
  it('writes the technology alone for the defaults', () => {
    expect(writeConfig(DEFAULT_CONFIG, technologyById(DEFAULT_CONFIG.technology).keys).toString()).toBe('tech=web-sdk');
  });

  it('reads the defaults from an empty query', () => {
    expect(readConfig(new URLSearchParams())).toEqual(DEFAULT_CONFIG);
  });

  it.each(TECHNOLOGIES.map((technology) => [technology.id, technology.keys] as const))(
    'round-trips the keys of %s and drops the rest',
    (technology, keys) => {
      const config: PlaygroundConfig = { ...RICH_CONFIG, technology };
      const params: URLSearchParams = writeConfig(config, keys);
      expect(readConfig(params)).toEqual(restrictedTo(config, keys));
    },
  );

  it('keeps the query the playground has always answered to', () => {
    const params = new URLSearchParams('mode=national&region=CA&cc=false&plus=fixed&regions=CA,US&types=MOBILE');
    const config: PlaygroundConfig = readConfig(params);
    expect(config.mode).toBe('national');
    expect(config.defaultRegion).toBe('CA');
    expect(config.callingCodeInInput).toBe(false);
    expect(config.plusPrefix).toBe('fixed');
    expect(config.regionFilter).toEqual(['CA', 'US']);
    expect(config.numberTypeFilter).toEqual(['MOBILE']);
  });

  it('leaves the display out of a national field and the plus prefix out of a field without the code', () => {
    const national: PlaygroundConfig = {
      ...DEFAULT_CONFIG,
      mode: 'national',
      callingCodeInInput: false,
      plusPrefix: 'fixed',
    };
    expect(writeConfig(national, technologyById('web-sdk').keys).toString()).toBe('tech=web-sdk&mode=national');
    const outside: PlaygroundConfig = { ...DEFAULT_CONFIG, callingCodeInInput: false, plusPrefix: 'fixed' };
    expect(writeConfig(outside, technologyById('web-sdk').keys).toString()).toBe('tech=web-sdk&cc=false');
  });

  it('snaps a default region outside the filter to the first filtered region', () => {
    const config: PlaygroundConfig = readConfig(new URLSearchParams('region=DE&regions=US,CA'));
    expect(config.defaultRegion).toBe('US');
  });

  it('ignores values no option accepts', () => {
    const config: PlaygroundConfig = readConfig(
      new URLSearchParams('tech=vue&mode=weird&region=ZZ&plus=maybe&history=-3&placeholder=UNKNOWN&form=hooks'),
    );
    expect(config).toEqual(DEFAULT_CONFIG);
  });
});

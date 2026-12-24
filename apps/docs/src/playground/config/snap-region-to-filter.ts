import type { PlaygroundConfig } from '../models';

/** A default region outside an active filter cannot seed the field. The first filtered region takes over. */
export function snapRegionToFilter(config: PlaygroundConfig): PlaygroundConfig {
  if (config.regionFilter === null || config.regionFilter.includes(config.defaultRegion)) return config;
  return { ...config, defaultRegion: config.regionFilter[0] };
}

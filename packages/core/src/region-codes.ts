import { RegionCode } from '@telixon/engine';
import { REGION_CODE_BY_INDEX } from './registry/region-code-by-index';

// The engine's two-letter codes in engine order, frozen, without the rows Google names 001. The open list type lets a region added to the engine change no consumer type.
export const REGION_CODES: readonly RegionCode[] = Object.freeze(
  REGION_CODE_BY_INDEX.filter((code): code is RegionCode => code !== null),
);

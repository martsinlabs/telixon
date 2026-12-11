import { getRegistry } from '@telixon/core/registry';
import { RegionCode } from '@telixon/engine';
import { ResolvedWalk } from '../models';
import { resolveRegionCodeFast } from './resolve-region-code';

// Region the number belongs to, else the fallback region (keeps the controllers' flag stable mid-typing).
export function resolveRegionCodeOrFallback(walk: ResolvedWalk, fallbackRegionIndex: number): RegionCode | null {
  return resolveRegionCodeFast(walk) ?? getRegistry().regionIds[fallbackRegionIndex] ?? null;
}

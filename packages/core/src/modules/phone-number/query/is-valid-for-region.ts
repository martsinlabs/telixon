import { getRegistry } from '@telixon/core/registry';
import { findRegionIndex, RegionCode } from '@telixon/engine';
import { ResolvedPhoneNumber } from '../models';
import { numberTypeForRegion } from './number-type-for-region';

// libphonenumber isValidNumberForRegion: true when the number matches the given region's patterns.
export function isValidForRegion(resolved: ResolvedPhoneNumber, region: RegionCode): boolean {
  const regionIndex: number = findRegionIndex(getRegistry().metadata, region);
  if (regionIndex === -1) return false;

  return numberTypeForRegion(resolved, regionIndex) !== null;
}

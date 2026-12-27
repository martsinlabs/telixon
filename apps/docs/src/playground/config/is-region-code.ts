import type { RegionCode } from '@telixon/core';
import { REGION_CODES } from '@telixon/core';

export function isRegionCode(value: string): value is RegionCode {
  return REGION_CODES.some((code: RegionCode): boolean => code === value);
}

import type { NumberType } from '@telixon/core';
import { FILTERABLE_NUMBER_TYPES } from '../constants';

/** Whether the value names a number type the panel offers. */
export function isFilterableNumberType(value: string): value is NumberType {
  return FILTERABLE_NUMBER_TYPES.some((type: NumberType): boolean => type === value);
}

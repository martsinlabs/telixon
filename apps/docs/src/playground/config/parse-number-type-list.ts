import type { NumberType } from '@telixon/core';
import { isFilterableNumberType } from './is-number-type';

/** The number types in a comma-separated list, upper-cased, in order, without repeats or unknown entries. */
export function parseNumberTypeList(raw: string): readonly NumberType[] {
  const types: NumberType[] = [];
  for (const entry of raw.toUpperCase().split(',')) {
    const type: string = entry.trim();
    if (isFilterableNumberType(type) && !types.includes(type)) types.push(type);
  }
  return types;
}

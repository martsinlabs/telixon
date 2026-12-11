import { NUMBER_TYPE_BY_TYPE_ID, NumberType } from '@telixon/engine';

function typeIdOf(name: NumberType): number {
  return NUMBER_TYPE_BY_TYPE_ID.indexOf(name);
}

// The engine type ids a public type reads, in lookup order. FIXED_LINE_OR_MOBILE reads the fixed line first, as libphonenumber getNumberDescByType does; UNKNOWN and a name outside the vocabulary read nothing.
const TYPE_IDS_BY_NUMBER_TYPE: Readonly<Record<NumberType, readonly number[]>> = {
  FIXED_LINE: [typeIdOf('FIXED_LINE')],
  MOBILE: [typeIdOf('MOBILE')],
  FIXED_LINE_OR_MOBILE: [typeIdOf('FIXED_LINE'), typeIdOf('MOBILE')],
  TOLL_FREE: [typeIdOf('TOLL_FREE')],
  PREMIUM_RATE: [typeIdOf('PREMIUM_RATE')],
  SHARED_COST: [typeIdOf('SHARED_COST')],
  VOIP: [typeIdOf('VOIP')],
  PERSONAL_NUMBER: [typeIdOf('PERSONAL_NUMBER')],
  PAGER: [typeIdOf('PAGER')],
  UAN: [typeIdOf('UAN')],
  VOICEMAIL: [typeIdOf('VOICEMAIL')],
  UNKNOWN: [],
};

export function resolveTypeIds(type: NumberType): readonly number[] {
  return TYPE_IDS_BY_NUMBER_TYPE[type] ?? [];
}

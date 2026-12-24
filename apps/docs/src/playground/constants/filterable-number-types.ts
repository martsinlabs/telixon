import type { NumberType } from '@telixon/core';
import { NUMBER_TYPES } from '@telixon/core';

/** The concrete types worth filtering by. The umbrella and the fallback entries stay out of the panel. */
export const FILTERABLE_NUMBER_TYPES: readonly NumberType[] = NUMBER_TYPES.filter(
  (type: NumberType): boolean => type !== 'FIXED_LINE_OR_MOBILE' && type !== 'UNKNOWN',
);

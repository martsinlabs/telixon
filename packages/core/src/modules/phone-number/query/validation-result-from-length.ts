import { containsLength, getMaxLength, getMinLength } from '@telixon/engine';
import { PossibilityResult } from '../models';

export function validationResultFromLength(mask: number, length: number): PossibilityResult {
  if (containsLength(mask, length)) return 'IS_POSSIBLE';
  if (length < getMinLength(mask)) return 'TOO_SHORT';
  if (length > getMaxLength(mask)) return 'TOO_LONG';
  return 'INVALID_LENGTH';
}

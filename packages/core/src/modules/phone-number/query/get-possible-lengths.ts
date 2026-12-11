import { forEachLength } from '@telixon/engine';

/** Ascending list of every length encoded in the mask. */
export function getPossibleLengths(mask: number): readonly number[] {
  const lengths: number[] = [];
  forEachLength(mask, (length: number) => {
    lengths.push(length);
  });
  return lengths;
}

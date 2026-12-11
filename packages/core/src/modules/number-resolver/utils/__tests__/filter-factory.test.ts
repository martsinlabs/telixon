import { NUMBER_TYPES } from '@telixon/core/number-types';
import { getRegistry } from '@telixon/core/registry';
import { findRegionIndex, GENERAL_DESC_TYPE_ID, RegionCode, TYPE_ID_MASK_BY_NUMBER_TYPE } from '@telixon/engine';
import { describe, expect, it } from 'vitest';
import { createNumberTypeFilter, createRegionFilter } from '../filter-factory';

function regionIndex(id: RegionCode): number {
  return findRegionIndex(getRegistry().metadata, id);
}

function countBits(filter: Uint8Array): number {
  let count = 0;
  for (const bit of filter) if (bit === 1) count++;
  return count;
}

describe('createRegionFilter', () => {
  it('sets bits for each valid region id', () => {
    const filter = createRegionFilter(['US', 'CA']);

    expect(filter[regionIndex('US')]).toBe(1);
    expect(filter[regionIndex('CA')]).toBe(1);
    expect(countBits(filter)).toBe(2);
  });

  it('returns an all-zero filter for an empty list', () => {
    const filter = createRegionFilter([]);

    expect(countBits(filter)).toBe(0);
  });

  it('does not set a bit for an unknown region id', () => {
    const filter = createRegionFilter(['US']);
    const beforeCount = countBits(filter);

    // @ts-expect-error 'ZZ' is not a CLDR region: runtime safeguard test
    const filterWithUnknown = createRegionFilter(['US', 'ZZ']);

    expect(countBits(filterWithUnknown)).toBe(beforeCount);
  });

  it('handles duplicate ids idempotently', () => {
    const filter = createRegionFilter(['US', 'US', 'US']);

    expect(filter[regionIndex('US')]).toBe(1);
    expect(countBits(filter)).toBe(1);
  });
});

describe('createNumberTypeFilter', () => {
  const { FIXED_LINE, MOBILE, TOLL_FREE, VOIP } = TYPE_ID_MASK_BY_NUMBER_TYPE;

  it('admits nothing for an empty list', () => {
    expect(createNumberTypeFilter([])).toBe(0);
  });

  it('sets the bit of a concrete type', () => {
    expect(createNumberTypeFilter(['MOBILE'])).toBe(MOBILE);
  });

  it('expands FIXED_LINE_OR_MOBILE to both FIXED_LINE and MOBILE bits', () => {
    expect(createNumberTypeFilter(['FIXED_LINE_OR_MOBILE'])).toBe(FIXED_LINE | MOBILE);
  });

  it('treats UNKNOWN as a no-op', () => {
    expect(createNumberTypeFilter(['UNKNOWN'])).toBe(0);
  });

  it('accumulates bits across multiple types', () => {
    expect(createNumberTypeFilter(['MOBILE', 'TOLL_FREE', 'VOIP'])).toBe(MOBILE | TOLL_FREE | VOIP);
  });

  it('FIXED_LINE_OR_MOBILE combined with MOBILE does not double-count the MOBILE bit', () => {
    expect(createNumberTypeFilter(['FIXED_LINE_OR_MOBILE', 'MOBILE'])).toBe(FIXED_LINE | MOBILE);
  });

  it('silently skips a type that is not in the metadata vocabulary', () => {
    // @ts-expect-error 'GIBBERISH' is not a NumberType: runtime safeguard test
    const filter = createNumberTypeFilter(['MOBILE', 'GIBBERISH']);

    expect(filter).toBe(MOBILE);
  });

  it('never sets the general description bit, even for every type at once', () => {
    expect(createNumberTypeFilter(NUMBER_TYPES) & (1 << GENERAL_DESC_TYPE_ID)).toBe(0);
  });
});

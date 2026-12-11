import { NUMBER_TYPES } from '@telixon/core/number-types';
import { getRegistry } from '@telixon/core/registry';
import { getPrefixCallingCodeIndex, NO_CALLING_CODE } from '@telixon/engine';
import { describe, expect, it } from 'vitest';
import { NumberResolver } from '../../number-resolver';
import { createNumberTypeFilter } from '../filter-factory';
import { stateMatchesFilters } from '../state-matches-filters';

function walkTo(digits: string): NumberResolver {
  const resolver = new NumberResolver();
  for (const digit of digits) resolver.advance(digit.charCodeAt(0) - 48);
  return resolver;
}

function matchAllRegions(): Uint8Array {
  return new Uint8Array(getRegistry().regionIds.length).fill(1);
}

function matchNoRegions(): Uint8Array {
  return new Uint8Array(getRegistry().regionIds.length);
}

function matchAllNumberTypes(): number {
  return createNumberTypeFilter(NUMBER_TYPES);
}

function matchNoNumberTypes(): number {
  return 0;
}

describe('stateMatchesFilters', () => {
  it('short-circuits to true when both filters are null', () => {
    expect(stateMatchesFilters(null, 0, null, null)).toBe(true);
    expect(stateMatchesFilters(walkTo('1416').segment, 42, null, null)).toBe(true);
  });

  // A prefix state carries the regions of the calling codes under it; the resolver checks it with no segment.
  describe('prefix state', () => {
    it('returns true with a match-all region filter', () => {
      const state = walkTo('1').callingCodeState;

      expect(getPrefixCallingCodeIndex(getRegistry().prefix, state)).not.toBe(NO_CALLING_CODE);
      expect(stateMatchesFilters(null, state, matchAllRegions(), null)).toBe(true);
    });

    it('returns false with a match-none region filter', () => {
      const state = walkTo('1').callingCodeState;

      expect(stateMatchesFilters(null, state, matchNoRegions(), null)).toBe(false);
    });

    it('ignores the number-type filter at a prefix state', () => {
      const state = walkTo('1').callingCodeState;

      expect(stateMatchesFilters(null, state, null, matchNoNumberTypes())).toBe(true);
    });

    it('reads a calling code still being typed through the regions under it', () => {
      const state = walkTo('4').callingCodeState;

      expect(getPrefixCallingCodeIndex(getRegistry().prefix, state)).toBe(NO_CALLING_CODE);
      expect(stateMatchesFilters(null, state, matchAllRegions(), null)).toBe(true);
      expect(stateMatchesFilters(null, state, matchNoRegions(), null)).toBe(false);
    });
  });

  describe('segment state', () => {
    it('returns true with match-all filters at a mid-walk state', () => {
      const resolver = walkTo('1416');

      expect(stateMatchesFilters(resolver.segment, resolver.state, matchAllRegions(), matchAllNumberTypes())).toBe(
        true,
      );
    });

    it('returns false when the region filter allows no region', () => {
      const resolver = walkTo('1416');

      expect(stateMatchesFilters(resolver.segment, resolver.state, matchNoRegions(), null)).toBe(false);
    });

    it('returns false when the number-type filter allows no type', () => {
      const resolver = walkTo('1416');

      expect(stateMatchesFilters(resolver.segment, resolver.state, null, matchNoNumberTypes())).toBe(false);
    });
  });
});

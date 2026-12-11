import { getRegistry } from '@telixon/core/registry';
import { Segment, SEGMENT_DEAD, stepSegment } from '@telixon/engine';
import { describe, expect, it } from 'vitest';
import { loadOracle } from '../oracle';
import { createAirtightEnumerator } from './airtight-enumerator';
import { buildEnumerationDomain } from './enumeration-domain';
import { decidingDigits, segmentOfCallingCode } from './number-reader';

// Proves "airtight": (1) every deciding-digit combination at every length, exactly once; (2) digits past
// the deciding point never change the outcome, so skipping them loses nothing.

const oracle = await loadOracle();
const { callingCodes } = buildEnumerationDomain(oracle);
const registry = getRegistry();

describe('Airtight enumerator really is airtight', () => {
  // Completeness: independently brute-force the intended set (every deciding-digit value, padded), and
  // check the enumerator yields exactly that - each member once, nothing missing, nothing extra.
  it('yields every deciding-digit combination at every length, exactly once', () => {
    const sample = callingCodes.slice(0, 6);
    const minLength = 1;
    const maxLength = 3;
    const enumerator = createAirtightEnumerator(registry, sample, minLength, maxLength);

    const expected = new Set<string>();
    let expectedTotal = 0;
    for (const code of sample) {
      const segment = segmentOfCallingCode(registry, code);
      if (segment === null) continue;
      const deciding = decidingDigits(segment, 0, maxLength + 1);
      for (let length = minLength; length <= maxLength; length++) {
        const decidingPart = Math.min(length, deciding);
        const filler = '0'.repeat(length - decidingPart);
        const combinations = 10 ** decidingPart;
        for (let value = 0; value < combinations; value++) {
          expected.add('+' + code + value.toString().padStart(decidingPart, '0') + filler);
        }
        expectedTotal += combinations;
      }
    }

    const produced: string[] = [];
    for (let index = 0; index < enumerator.total; index++) produced.push(enumerator.at(index));
    const producedSet = new Set(produced);

    expect(enumerator.total).toBe(expectedTotal); // the total count is exactly the number of combinations
    expect(produced.length).toBe(producedSet.size); // no number is produced twice
    expect(producedSet).toEqual(expected); // exactly the complete set: nothing missing, nothing extra
  });

  // Skipping trailing digits is safe: for the lowest-depth codes, brute-force every number past the
  // deciding point and confirm each ends exactly where its deciding-digit representative ends.
  it('trailing digits past the deciding point never change where the reader ends', () => {
    const finalPosition = (segment: Segment, national: string): number => {
      let position = 0;
      for (let index = 0; index < national.length && position !== SEGMENT_DEAD; index++) {
        position = stepSegment(segment, position, national.charCodeAt(index) - 48);
      }
      return position;
    };

    const lowDepthCodes = callingCodes
      .map((code) => ({ code, segment: segmentOfCallingCode(registry, code) }))
      .filter((entry): entry is { code: string; segment: Segment } => entry.segment !== null)
      .map((entry) => ({ ...entry, deciding: decidingDigits(entry.segment, 0, 16) }))
      .filter((entry) => entry.deciding <= 2);

    expect(lowDepthCodes.length).toBeGreaterThan(0);

    let checked = 0;
    let mismatches = 0;
    for (const { segment, deciding } of lowDepthCodes) {
      const length = deciding + 3; // three digits past the deciding point, all of which must be irrelevant
      const everyNumber = 10 ** length;
      for (let value = 0; value < everyNumber; value++) {
        const national = value.toString().padStart(length, '0');
        const representative = national.slice(0, deciding) + '0'.repeat(length - deciding);
        if (finalPosition(segment, national) !== finalPosition(segment, representative)) mismatches++;
        checked++;
      }
    }

    console.log(
      `Checked ${checked.toLocaleString()} full numbers across ${lowDepthCodes.length} low-depth calling codes; trailing-digit mismatches: ${mismatches}`,
    );
    expect(mismatches).toBe(0);
  });
});

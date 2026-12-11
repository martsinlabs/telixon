import { parsePhoneNumber } from '@telixon/core';
import { describe, expect, it } from 'vitest';
import { buildCorpus, CorpusEntry, loadOracle } from '../oracle';
import { describeOrigin } from './describe-origin';
import { COMPARED_METHODS, MethodName } from './models';

// A clipboard carries the digits of the page it came from. Google maps three non-ASCII scripts in
// DIGIT_MAPPINGS and reads no others; one example per region and non-geographical calling code is
// compared in all four.

const oracle = await loadOracle();

// The first sampled example of every region and non-geographical calling code.
function firstExamplePerOrigin(entries: readonly CorpusEntry[]): CorpusEntry[] {
  const seen = new Set<string>();
  const firsts: CorpusEntry[] = [];
  for (const entry of entries) {
    const origin: string = describeOrigin(entry);
    if (seen.has(origin)) continue;
    seen.add(origin);
    firsts.push(entry);
  }
  return firsts;
}

const examples: readonly CorpusEntry[] = firstExamplePerOrigin(buildCorpus(oracle));

const SCRIPTS = [
  { name: 'fullwidth', zero: 0xff10, mapped: true },
  { name: 'arabic-indic', zero: 0x0660, mapped: true },
  { name: 'extended arabic-indic', zero: 0x06f0, mapped: true },
  { name: 'devanagari', zero: 0x0966, mapped: false },
] as const;

function inScript(digits: string, zero: number): string {
  let written = '';
  for (const digit of digits) written += String.fromCharCode(zero + Number(digit));
  return written;
}

function telixonAnswers(input: string): Record<string, string> {
  const number = parsePhoneNumber(input);
  const answers: Record<string, string> = {};
  for (const method of COMPARED_METHODS as readonly MethodName[]) {
    answers[method] = String((number as unknown as Record<string, () => unknown>)[method]!());
  }
  return answers;
}

describe('Digit scripts resolve exactly like Google', () => {
  it('answers every example written in each script the way Google answers it', () => {
    let compared = 0;
    let rejected = 0;

    for (const example of examples) {
      const origin: string = describeOrigin(example);
      const digits: string = example.e164.slice(1);

      for (const script of SCRIPTS) {
        const input = `+${inScript(digits, script.zero)}`;
        const theirs = oracle.evaluate(input);
        const ours = telixonAnswers(input);

        if (theirs === null) {
          // Google rejects the input, so the script is one it does not read; neither do we.
          expect(script.mapped, `${origin} ${script.name}`).toBe(false);
          expect(ours['isValid'], `${origin} ${script.name}`).toBe('false');
          rejected++;
          continue;
        }

        for (const method of COMPARED_METHODS as readonly MethodName[]) {
          expect(ours[method], `${origin} ${script.name} ${method}`).toBe(String(theirs[method]));
        }
        compared++;
      }
    }

    expect(compared).toBeGreaterThan(400);
    expect(rejected).toBeGreaterThan(200);
  }, 120_000);
});

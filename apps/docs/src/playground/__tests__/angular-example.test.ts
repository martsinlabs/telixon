import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EMPTY_TEXT as ANGULAR_EMPTY_TEXT,
  DEFAULT_SEARCH_LABEL as ANGULAR_SEARCH_LABEL,
  DEFAULT_TRIGGER_LABEL as ANGULAR_TRIGGER_LABEL,
} from '../../../../../packages/angular/src/lib/region-picker/constants/labels';
import {
  DEFAULT_EMPTY_TEXT as ELEMENT_EMPTY_TEXT,
  DEFAULT_SEARCH_LABEL as ELEMENT_SEARCH_LABEL,
  DEFAULT_TRIGGER_LABEL as ELEMENT_TRIGGER_LABEL,
} from '../../../../../packages/web-components/src/region-picker/constants/labels';
import { DEFAULT_CONFIG, PICKER_EMPTY_TEXT, PICKER_SEARCH_LABEL, PICKER_TRIGGER_LABEL } from '../constants';
import { angularStyles } from '../technologies/angular/files';

const repoRoot: string = join(dirname(fileURLToPath(import.meta.url)), '../../../../..');

describe('the Angular demo', () => {
  it('runs on the stylesheet the Angular tab shows', () => {
    const example: string = readFileSync(join(repoRoot, 'examples/angular/playground/src/contact.css'), 'utf8');
    expect(example).toBe(angularStyles({ ...DEFAULT_CONFIG, picker: true }));
  });

  it('receives the picker texts both packages default to', () => {
    expect(PICKER_TRIGGER_LABEL).toBe(ANGULAR_TRIGGER_LABEL);
    expect(PICKER_SEARCH_LABEL).toBe(ANGULAR_SEARCH_LABEL);
    expect(PICKER_EMPTY_TEXT).toBe(ANGULAR_EMPTY_TEXT);
    expect(PICKER_TRIGGER_LABEL).toBe(ELEMENT_TRIGGER_LABEL);
    expect(PICKER_SEARCH_LABEL).toBe(ELEMENT_SEARCH_LABEL);
    expect(PICKER_EMPTY_TEXT).toBe(ELEMENT_EMPTY_TEXT);
  });
});

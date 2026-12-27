import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { TechnologyModule } from '../models';
import { TECHNOLOGIES } from '../technologies';

const DOCS_ROOT = new URL('../../content/docs/', import.meta.url);

/** The source of the docs page a path such as `/core/#install` points into. */
function docsPage(docsPath: string): string {
  const [path] = docsPath.split('#');
  return readFileSync(fileURLToPath(new URL(`.${path}index.mdx`, DOCS_ROOT)), 'utf8');
}

describe('the install guides', () => {
  it.each(TECHNOLOGIES.map((technology) => [technology.id, technology] as const))(
    'point %s at an install section of the docs carrying the same command',
    (_id, technology: TechnologyModule) => {
      expect(technology.install.docsPath.endsWith('/#install')).toBe(true);
      const page: string = docsPage(technology.install.docsPath);
      expect(page).toContain('\n## Install\n');
      expect(page).toContain(`\n${technology.install.command}\n`);
    },
  );
});

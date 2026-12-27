import { describe, expect, it } from 'vitest';
import { installCommandWords, type InstallCommandWord } from '../code';
import { TECHNOLOGIES } from '../technologies';

const HEX_COLOR = /^#[0-9a-f]{6}$/;
const TOOLS: readonly string[] = ['npm', 'ng'];
const VERBS: readonly string[] = ['install', 'add'];
const PACKAGE_SCOPE_PREFIX = '@telixon/';

describe('the install command words', () => {
  it.each(TECHNOLOGIES.map((technology) => [technology.id, technology.install.command] as const))(
    'split the %s command into its tool, its verb, and its packages',
    (_id, command: string) => {
      const words: readonly InstallCommandWord[] = installCommandWords(command);
      expect(words.map((word: InstallCommandWord): string => word.text).join(' ')).toBe(command);
      expect(TOOLS).toContain(words[0]?.text);
      expect(VERBS).toContain(words[1]?.text);
      for (const word of words.slice(2)) expect(word.text.startsWith(PACKAGE_SCOPE_PREFIX)).toBe(true);
    },
  );

  it('color every word with both themes', () => {
    const words: readonly InstallCommandWord[] = installCommandWords('npm install @telixon/core');
    for (const word of words) {
      expect(word.light).toMatch(HEX_COLOR);
      expect(word.dark).toMatch(HEX_COLOR);
      expect(word.light).not.toBe(word.dark);
    }
    const colors: ReadonlySet<string> = new Set(words.map((word: InstallCommandWord): string => word.dark));
    expect(colors.size).toBe(words.length);
  });

  it('refuse a command without a package', () => {
    expect((): readonly InstallCommandWord[] => installCommandWords('npm install')).toThrow();
  });
});

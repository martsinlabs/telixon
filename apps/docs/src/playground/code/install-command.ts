import type { ThemeRegistrationRaw } from '@shikijs/core';
import { telixonDarkTheme, telixonLightTheme } from '../../code-themes.mjs';

/** One word of the install command with the color each code theme gives the token it stands for. */
export interface InstallCommandWord {
  readonly text: string;
  readonly light: string;
  readonly dark: string;
}

// The command reads like a line of code: the tool is a call, its verb a keyword, every package a string.
const TOOL_SCOPE = 'entity.name.function';
const VERB_SCOPE = 'keyword.control';
const PACKAGE_SCOPE = 'string';
const TOOL_INDEX = 0;
const VERB_INDEX = 1;
const SHORTEST_COMMAND = 3;

/** The foreground a theme gives a scope. Both site themes list every scope used here. */
function foreground(theme: ThemeRegistrationRaw, scope: string): string {
  for (const setting of theme.settings) {
    const scopes: readonly string[] = typeof setting.scope === 'string' ? [setting.scope] : (setting.scope ?? []);
    if (scopes.includes(scope) && setting.settings.foreground !== undefined) return setting.settings.foreground;
  }
  throw new Error(`The ${theme.name ?? 'code'} theme has no foreground for ${scope}.`);
}

function scopeAt(index: number): string {
  if (index === TOOL_INDEX) return TOOL_SCOPE;
  if (index === VERB_INDEX) return VERB_SCOPE;
  return PACKAGE_SCOPE;
}

/** The command as its words: the tool, then its verb, then the packages, each carrying both theme colors. */
export function installCommandWords(command: string): readonly InstallCommandWord[] {
  const words: readonly string[] = command.split(' ');
  if (words.length < SHORTEST_COMMAND) {
    throw new Error(`The install command "${command}" lacks a tool, a verb, or a package.`);
  }
  return words.map((text: string, index: number): InstallCommandWord => {
    const scope: string = scopeAt(index);
    return { text, light: foreground(telixonLightTheme, scope), dark: foreground(telixonDarkTheme, scope) };
  });
}

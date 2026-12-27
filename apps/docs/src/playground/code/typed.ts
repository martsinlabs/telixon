import type { ScriptLanguage } from '../models';

/** Writes type syntax into a TypeScript file and nothing into its JavaScript twin. */
export type TypeWriter = (annotation: string) => string;

export function typeWriter(script: ScriptLanguage): TypeWriter {
  return (annotation: string): string => (script === 'typescript' ? annotation : '');
}

/** The name of the script file for the language. */
export function scriptFileName(stem: string, script: ScriptLanguage): string {
  return `${stem}.${script === 'typescript' ? 'ts' : 'js'}`;
}

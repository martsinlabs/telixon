// The line width the generated files wrap at, the same as the repository's own code.
export const LINE_WIDTH = 120;

export type LiteralEntry = readonly [key: string, literal: string];

/** The entries as a one-line object literal. */
export function inlineObject(entries: readonly LiteralEntry[]): string {
  return `{ ${entries.map(([key, literal]: LiteralEntry): string => `${key}: ${literal}`).join(', ')} }`;
}

/**
 * A call taking one object literal, on one line while it fits and spread over lines otherwise.
 * `head` ends with the opening parenthesis and `tail` holds the closing one.
 */
export function objectCallLines(head: string, entries: readonly LiteralEntry[], tail: string): readonly string[] {
  if (entries.length === 0) return [`${head}${tail}`];
  const inline = `${head}${inlineObject(entries)}${tail}`;
  if (inline.length <= LINE_WIDTH) return [inline];
  return [`${head}{`, ...entries.map(([key, literal]: LiteralEntry): string => `  ${key}: ${literal},`), `}${tail}`];
}

/**
 * An opening or a void tag, on one line while it fits and with one attribute per line otherwise,
 * the way Prettier lays markup out.
 */
export function tagLines(indent: string, tag: string, attributes: readonly string[], selfClosing: boolean): string[] {
  const close: string = selfClosing ? ' />' : '>';
  const inline = `${indent}<${tag}${attributes.map((attribute: string): string => ` ${attribute}`).join('')}${close}`;
  if (inline.length <= LINE_WIDTH) return [inline];
  return [
    `${indent}<${tag}`,
    ...attributes.map((attribute: string): string => `${indent}  ${attribute}`),
    `${indent}${selfClosing ? '/>' : '>'}`,
  ];
}

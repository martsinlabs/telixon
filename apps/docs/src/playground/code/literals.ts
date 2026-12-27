/** A single-quoted string literal for a generated script. */
export function quote(text: string): string {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/** An inline array literal of string literals. */
export function stringList(values: readonly string[]): string {
  return `[${values.map(quote).join(', ')}]`;
}

/** An attribute with a double-quoted value for generated markup. */
export function attributeValue(name: string, text: string): string {
  return `${name}="${text.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`;
}

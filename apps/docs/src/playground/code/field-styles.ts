// The stylesheet every tab's field shares. The colors follow the page's color scheme through
// light-dark(), which lets the one file serve the light and the dark site alike.

export const FIELD_BASE_STYLES = `/* The colors follow the page's color scheme through light-dark(). */
.phone-field {
  --field-surface: light-dark(#ffffff, #111514);
  --field-text: light-dark(#1c1f1e, #edf1ef);
  --field-muted: light-dark(#66716d, #98a39f);
  --field-border: light-dark(#c9d1ce, #3a423f);
  --field-accent: #26997b;

  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.375rem;
  max-width: 24rem;
  color: var(--field-text);
}

.phone-field__label {
  font-size: 0.875rem;
  font-weight: 600;
}

.phone-field__control {
  display: flex;
  align-items: stretch;
  gap: 0.5rem;
}

.phone-field__input {
  flex: 1;
  min-width: 0;
  padding: 0.625rem 0.875rem;
  border: 1px solid var(--field-border);
  border-radius: 0.5rem;
  background: var(--field-surface);
  color: inherit;
  font: inherit;
  font-variant-numeric: tabular-nums;
}

.phone-field__input:focus-visible {
  outline: none;
  border-color: var(--field-accent);
  box-shadow: 0 0 0 1px var(--field-accent);
}

.phone-field__input::placeholder {
  color: var(--field-muted);
}`;

/** The custom properties the region picker element reads, tuned to the field's palette. */
export const PICKER_ELEMENT_STYLES = `.phone-field telixon-region-picker {
  --tlx-picker-surface: var(--field-surface);
  --tlx-picker-text: var(--field-text);
  --tlx-picker-border: var(--field-border);
  --tlx-picker-radius: 0.5rem;
}`;

/** Joins stylesheet blocks with one blank line between them. */
export function joinStyles(blocks: readonly string[]): string {
  return `${blocks.join('\n\n')}\n`;
}

import {
  FIELD_BASE_STYLES,
  joinStyles,
  objectCallLines,
  quote,
  scriptFileName,
  stringList,
  typeWriter,
  type LiteralEntry,
} from '../../code';
import type { CodeFile, PlaygroundConfig, ScriptLanguage } from '../../models';
import { optionEntries } from '../shared';

const PICKER_STYLES = `.phone-field__region {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0 0.75rem;
  border: 1px solid var(--field-border);
  border-radius: 0.5rem;
  background: var(--field-surface);
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  cursor: pointer;
}

.phone-field__region:focus-visible {
  outline: none;
  border-color: var(--field-accent);
  box-shadow: 0 0 0 1px var(--field-accent);
}

.phone-field .tlx-flag {
  width: 1.25rem;
  border-radius: 2px;
}

.phone-field__calling-code {
  color: var(--field-muted);
  font-variant-numeric: tabular-nums;
}

.phone-field__chevron {
  width: 0.4em;
  height: 0.4em;
  margin-top: -0.2em;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  opacity: 0.6;
  transform: rotate(45deg);
}

.phone-field__popup {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 10;
  width: min(20rem, 100%);
  margin-top: 0.25rem;
  padding: 0.5rem;
  border: 1px solid var(--field-border);
  border-radius: 0.5rem;
  background: var(--field-surface);
  box-shadow: 0 4px 16px rgb(0 0 0 / 12%);
}

.phone-field__search {
  width: 100%;
  box-sizing: border-box;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--field-border);
  border-radius: 0.375rem;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
}

.phone-field__search:focus-visible {
  outline: none;
  border-color: var(--field-accent);
  box-shadow: 0 0 0 1px var(--field-accent);
}

.phone-field__listbox {
  max-height: 15rem;
  margin: 0.5rem 0 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  scrollbar-width: thin;
}

.phone-field__listbox li {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  cursor: pointer;
}

.phone-field__listbox li[data-active] {
  background: rgb(38 153 123 / 10%);
}

.phone-field__listbox li[aria-selected='true'] {
  background: rgb(38 153 123 / 18%);
}

.phone-field__option-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.phone-field__option-calling-code {
  color: var(--field-muted);
  font-variant-numeric: tabular-nums;
}

.phone-field__empty {
  justify-content: center;
  color: var(--field-muted);
  cursor: default;
}`;

/** Whether the trigger shows the calling code. With the code typed in the field, the trigger keeps the flag alone. */
export function triggerShowsCallingCode(config: PlaygroundConfig): boolean {
  return !(config.mode === 'international' && config.callingCodeInInput);
}

export function webSdkMarkup(config: PlaygroundConfig): string {
  const lines: string[] = [
    '<div class="phone-field">',
    '  <label class="phone-field__label" for="phone">Phone number</label>',
  ];
  lines.push('  <div class="phone-field__control">');
  if (config.picker) {
    lines.push('    <button class="phone-field__region" type="button" aria-label="Select region">');
    lines.push('      <span class="tlx-flag" aria-hidden="true"><span class="tlx-flag__image"></span></span>');
    if (triggerShowsCallingCode(config)) lines.push('      <span class="phone-field__calling-code"></span>');
    lines.push('      <span class="phone-field__chevron" aria-hidden="true"></span>');
    lines.push('    </button>');
  }
  lines.push('    <input id="phone" class="phone-field__input" type="tel" autocomplete="tel" />');
  lines.push('  </div>');
  if (config.picker) {
    lines.push('  <div class="phone-field__popup" hidden>');
    lines.push(
      '    <input class="phone-field__search" type="text" aria-label="Search regions" placeholder="Search regions" />',
    );
    lines.push('    <ul class="phone-field__listbox"></ul>');
    lines.push('  </div>');
  }
  lines.push('</div>');
  return `${lines.join('\n')}\n`;
}

export function webSdkStyles(config: PlaygroundConfig): string {
  return joinStyles(config.picker ? [FIELD_BASE_STYLES, PICKER_STYLES] : [FIELD_BASE_STYLES]);
}

/** The entries of the region list options, in the order the generated file writes them. */
export function regionListEntries(config: PlaygroundConfig): readonly LiteralEntry[] {
  const entries: LiteralEntry[] = [];
  if (config.regionFilter !== null) entries.push(['regionFilter', stringList(config.regionFilter)]);
  if (config.numberTypeFilter !== null) entries.push(['numberTypeFilter', stringList(config.numberTypeFilter)]);
  if (config.prioritize.length > 0) entries.push(['prioritize', stringList(config.prioritize)]);
  if (config.sort !== 'alphabetical') entries.push(['sort', quote(config.sort)]);
  if (config.locale !== '') entries.push(['locale', quote(config.locale)]);
  return entries;
}

export function webSdkScript(config: PlaygroundConfig, script: ScriptLanguage): string {
  const t = typeWriter(script);
  const picker: boolean = config.picker;
  const showsCode: boolean = triggerShowsCallingCode(config);

  const lines: string[] = [`import { installAllRegions } from '@telixon/core/all';`];
  if (picker) {
    if (script === 'typescript') lines.push(`import type { RegionOption } from '@telixon/web-sdk';`);
    lines.push(
      `import { attachRegionPicker, createPhoneInput, createRegionList, createRegionPicker } from '@telixon/web-sdk';`,
    );
    lines.push(`import { flagTransform } from '@telixon/web-sdk/flags';`);
    lines.push(`import '@telixon/web-sdk/flags/flags.css';`);
  } else {
    lines.push(`import { createPhoneInput } from '@telixon/web-sdk';`);
  }
  lines.push('');
  lines.push('installAllRegions();');
  lines.push('');
  lines.push(`const input = document.querySelector${t('<HTMLInputElement>')}('#phone')${t('!')};`);
  if (picker) {
    lines.push(`const trigger = document.querySelector${t('<HTMLButtonElement>')}('.phone-field__region')${t('!')};`);
    lines.push(`const flag = trigger.querySelector${t('<HTMLElement>')}('.tlx-flag__image')${t('!')};`);
    if (showsCode) {
      lines.push(
        `const callingCode = trigger.querySelector${t('<HTMLElement>')}('.phone-field__calling-code')${t('!')};`,
      );
    }
    lines.push(`const popup = document.querySelector${t('<HTMLElement>')}('.phone-field__popup')${t('!')};`);
    lines.push(`const search = popup.querySelector${t('<HTMLInputElement>')}('.phone-field__search')${t('!')};`);
    lines.push(`const listbox = popup.querySelector${t('<HTMLElement>')}('.phone-field__listbox')${t('!')};`);
  }
  lines.push('');
  const phoneEntries: LiteralEntry[] = [
    ...optionEntries(config, { initialValue: true, history: true, placeholder: true }),
    ['input', 'input'],
  ];
  lines.push(...objectCallLines('const phone = createPhoneInput(', phoneEntries, ');'));
  if (picker) {
    lines.push('');
    lines.push("// The list the picker reads its rows from. The field's filters narrow it the same way.");
    lines.push(...objectCallLines('const regions = createRegionList(', regionListEntries(config), ');'));
    lines.push('const picker = createRegionPicker({ regions, phone });');
    lines.push('');
    lines.push(`function renderOption(option${t(': RegionOption')})${t(': HTMLElement')} {`);
    lines.push(`  const row = document.createElement('li');`);
    lines.push(`  const cell = document.createElement('span');`);
    lines.push(`  cell.className = 'tlx-flag';`);
    lines.push(`  cell.setAttribute('aria-hidden', 'true');`);
    lines.push(`  const image = document.createElement('span');`);
    lines.push(`  image.className = 'tlx-flag__image';`);
    lines.push('  image.style.transform = flagTransform(option.region);');
    lines.push('  cell.append(image);');
    lines.push(`  const name = document.createElement('span');`);
    lines.push(`  name.className = 'phone-field__option-name';`);
    lines.push('  name.textContent = option.displayName;');
    lines.push(`  const code = document.createElement('span');`);
    lines.push(`  code.className = 'phone-field__option-calling-code';`);
    lines.push('  code.textContent = `+${option.callingCode}`;');
    lines.push('  row.append(cell, name, code);');
    lines.push('  return row;');
    lines.push('}');
    lines.push('');
    lines.push(`function renderEmpty()${t(': HTMLElement')} {`);
    lines.push(`  const row = document.createElement('li');`);
    lines.push(`  row.className = 'phone-field__empty';`);
    lines.push(`  row.textContent = 'No matches';`);
    lines.push('  return row;');
    lines.push('}');
    lines.push('');
    lines.push(
      showsCode
        ? '// The trigger shows the selected region.'
        : '// The trigger shows the selected region. The calling code lives in the input, which leaves the flag alone here.',
    );
    lines.push(`function renderTrigger(selected${t(': RegionOption | null')})${t(': void')} {`);
    lines.push('  flag.style.transform = flagTransform(selected === null ? null : selected.region);');
    if (showsCode) lines.push("  callingCode.textContent = selected === null ? '' : `+${selected.callingCode}`;");
    lines.push('}');
    lines.push('');
    lines.push('attachRegionPicker({');
    lines.push('  picker,');
    lines.push('  trigger,');
    lines.push('  popup,');
    lines.push('  search,');
    lines.push('  listbox,');
    lines.push('  renderOption,');
    lines.push('  renderEmpty,');
    lines.push('  renderTrigger,');
    lines.push('  returnFocusTo: input,');
    if (!config.autoFocus) lines.push('  autoFocus: false,');
    lines.push('});');
  }
  lines.push('');
  lines.push('// The placeholder follows the region.');
  lines.push('phone.subscribe((state) => {');
  lines.push("  input.placeholder = state.placeholder ?? '';");
  lines.push('});');
  lines.push("input.placeholder = phone.getState().placeholder ?? '';");
  return `${lines.join('\n')}\n`;
}

export function webSdkFiles(config: PlaygroundConfig, script: ScriptLanguage): readonly CodeFile[] {
  return [
    { name: 'index.html', language: 'html', code: webSdkMarkup(config) },
    { name: scriptFileName('main', script), language: script, code: webSdkScript(config, script) },
    { name: 'styles.css', language: 'css', code: webSdkStyles(config) },
  ];
}

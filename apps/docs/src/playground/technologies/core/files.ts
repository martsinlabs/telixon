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
import { displayLiteral } from '../shared';

/** The chevron of the region select, drawn in a gray both color schemes read. */
const CHEVRON_IMAGE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%237f8a85' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";

/** The region select of the core field, a native control, since the core carries no flags. */
const REGION_STYLES = `.phone-field__region {
  padding: 0 2rem 0 0.75rem;
  border: 1px solid var(--field-border);
  border-radius: 0.5rem;
  background: var(--field-surface) ${CHEVRON_IMAGE} no-repeat right 0.75rem center / 0.625rem auto;
  color: inherit;
  font: inherit;
  font-size: 0.875rem;
  appearance: none;
  cursor: pointer;
}

.phone-field__region:focus-visible {
  outline: none;
  border-color: var(--field-accent);
  box-shadow: 0 0 0 1px var(--field-accent);
}`;

export function coreMarkup(): string {
  return `<div class="phone-field">
  <label class="phone-field__label" for="phone">Phone number</label>
  <div class="phone-field__control">
    <select class="phone-field__region" aria-label="Region"></select>
    <input id="phone" class="phone-field__input" type="tel" autocomplete="tel" />
  </div>
</div>
`;
}

export function coreStyles(): string {
  return joinStyles([FIELD_BASE_STYLES, REGION_STYLES]);
}

/** The entries of the controller config, in the order the generated file writes them. */
function controllerEntries(config: PlaygroundConfig): readonly LiteralEntry[] {
  const entries: LiteralEntry[] = [['defaultRegion', quote(config.defaultRegion)]];
  if (config.mode === 'international') entries.push(['display', displayLiteral(config)]);
  if (config.strict) entries.push(['strict', 'true']);
  if (config.initialValue !== '') entries.push(['initialValue', quote(config.initialValue)]);
  if (config.maxHistorySize !== null) entries.push(['maxHistorySize', String(config.maxHistorySize)]);
  return entries;
}

export function coreScript(config: PlaygroundConfig, script: ScriptLanguage): string {
  const t = typeWriter(script);
  const factory: string =
    config.mode === 'national' ? 'createNationalInputController' : 'createInternationalInputController';
  const filtered: boolean = config.regionFilter !== null;
  const names: string[] = filtered ? [factory] : ['REGION_CODES', factory];
  names.push('getCallingCodeForRegion');

  const lines: string[] = [];
  if (script === 'typescript')
    lines.push(`import type { InputState${filtered ? ', RegionCode' : ''} } from '@telixon/core';`);
  lines.push(`import { ${names.join(', ')} } from '@telixon/core';`);
  lines.push(`import { installAllRegions } from '@telixon/core/all';`);
  lines.push('');
  lines.push('installAllRegions();');
  lines.push('');
  lines.push(...objectCallLines(`const controller = ${factory}(`, controllerEntries(config), ');'));
  if (config.regionFilter === null) {
    lines.push('const regions = REGION_CODES;');
  } else {
    lines.push(`const regions${t(': readonly RegionCode[]')} = ${stringList(config.regionFilter)};`);
    lines.push('controller.setRegionFilter(regions);');
  }
  if (config.numberTypeFilter !== null) {
    lines.push(`controller.setNumberTypeFilter(${stringList(config.numberTypeFilter)});`);
  }
  lines.push('');
  lines.push(`const input = document.querySelector${t('<HTMLInputElement>')}('#phone')${t('!')};`);
  lines.push(`const select = document.querySelector${t('<HTMLSelectElement>')}('.phone-field__region')${t('!')};`);
  lines.push('');
  lines.push('for (const region of regions) {');
  lines.push('  select.add(new Option(`${region} +${getCallingCodeForRegion(region)}`, region));');
  lines.push('}');
  lines.push('');
  lines.push(`function apply(state${t(': InputState')})${t(': void')} {`);
  lines.push('  input.value = state.value;');
  lines.push('  input.setSelectionRange(state.selectionStart, state.selectionEnd);');
  lines.push('  if (state.region !== null) select.value = state.region;');
  lines.push('}');
  lines.push('');
  lines.push('apply(controller.currentState);');
  lines.push('');
  lines.push(`input.addEventListener('beforeinput', (event) => {`);
  lines.push('  event.preventDefault();');
  lines.push('  const value = input.value;');
  lines.push('  const start = input.selectionStart ?? 0;');
  lines.push('  const end = input.selectionEnd ?? 0;');
  lines.push('');
  lines.push(`  if (event.inputType === 'deleteContentBackward') {`);
  lines.push('    apply(controller.deleteBackward(value, start, end));');
  lines.push(`  } else if (event.inputType === 'deleteContentForward') {`);
  lines.push('    apply(controller.deleteForward(value, start, end));');
  lines.push('  } else {');
  lines.push(`    const text = event.data ?? event.dataTransfer?.getData('text') ?? '';`);
  lines.push('    apply(controller.insert(value, text, start, end));');
  lines.push('  }');
  lines.push('});');
  lines.push('');
  lines.push(`input.addEventListener('keydown', (event) => {`);
  lines.push('  if (!event.metaKey && !event.ctrlKey) return;');
  lines.push('  const key = event.key.toLowerCase();');
  lines.push(`  if (key !== 'z' && key !== 'y') return;`);
  lines.push('  event.preventDefault();');
  lines.push(`  const isRedo = (key === 'z' && event.shiftKey) || key === 'y';`);
  lines.push('  apply(isRedo ? controller.redo() : controller.undo());');
  lines.push('});');
  lines.push('');
  lines.push(`select.addEventListener('change', () => {`);
  lines.push('  apply(controller.setRegion(regions[select.selectedIndex]));');
  lines.push('});');
  return `${lines.join('\n')}\n`;
}

export function coreFiles(config: PlaygroundConfig, script: ScriptLanguage): readonly CodeFile[] {
  return [
    { name: 'index.html', language: 'html', code: coreMarkup() },
    { name: scriptFileName('main', script), language: script, code: coreScript(config, script) },
    { name: 'styles.css', language: 'css', code: coreStyles() },
  ];
}

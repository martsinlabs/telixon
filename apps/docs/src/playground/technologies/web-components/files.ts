import {
  FIELD_BASE_STYLES,
  PICKER_ELEMENT_STYLES,
  attributeValue,
  joinStyles,
  scriptFileName,
  tagLines,
} from '../../code';
import type { CodeFile, PlaygroundConfig, ScriptLanguage } from '../../models';

/** The field element reports its validity as custom states, which the stylesheet reads. */
const INVALID_STYLES = `.phone-field__control:state(user-invalid) .phone-field__input {
  border-color: light-dark(#ce2c31, #f0787b);
}`;

/** The attributes of `<telixon-phone-field>`, each one left out while the panel holds its default. */
export function phoneFieldAttributes(config: PlaygroundConfig): readonly string[] {
  const attributes: string[] = ['class="phone-field__control"'];
  if (config.mode === 'national') attributes.push('mode="national"');
  attributes.push(attributeValue('default-region', config.defaultRegion));
  if (config.mode === 'international') {
    if (!config.callingCodeInInput) attributes.push('calling-code-in-input="false"');
    else if (config.plusPrefix !== 'none') attributes.push(attributeValue('plus-prefix', config.plusPrefix));
  }
  if (config.strict) attributes.push('strict');
  if (config.regionFilter !== null) attributes.push(attributeValue('region-filter', config.regionFilter.join(', ')));
  if (config.numberTypeFilter !== null) {
    attributes.push(attributeValue('number-type-filter', config.numberTypeFilter.join(', ')));
  }
  if (config.placeholderNumberType !== null) {
    attributes.push(attributeValue('placeholder-number-type', config.placeholderNumberType));
  }
  if (config.autoPlaceholder) attributes.push('auto-placeholder');
  if (config.initialValue !== '') attributes.push(attributeValue('value', config.initialValue));
  if (config.required) attributes.push('required');
  if (config.disabled) attributes.push('disabled');
  if (config.readonly) attributes.push('readonly');
  return attributes;
}

/** The attributes of `<telixon-region-picker>`, each one left out while the panel holds its default. */
export function regionPickerAttributes(config: PlaygroundConfig): readonly string[] {
  const attributes: string[] = [];
  if (config.locale !== '') attributes.push(attributeValue('locale', config.locale));
  if (config.prioritize.length > 0) attributes.push(attributeValue('prioritize', config.prioritize.join(', ')));
  if (config.sort !== 'alphabetical') attributes.push(attributeValue('sort', config.sort));
  if (config.triggerLabel !== '') attributes.push(attributeValue('trigger-label', config.triggerLabel));
  if (config.searchLabel !== '') attributes.push(attributeValue('search-label', config.searchLabel));
  if (config.emptyText !== '') attributes.push(attributeValue('empty-text', config.emptyText));
  if (!config.autoFocus) attributes.push('auto-focus="false"');
  return attributes;
}

export function webComponentsMarkup(config: PlaygroundConfig): string {
  const lines: string[] = [
    '<div class="phone-field">',
    '  <label class="phone-field__label" for="phone">Phone number</label>',
  ];
  lines.push(...tagLines('  ', 'telixon-phone-field', phoneFieldAttributes(config), false));
  if (config.picker) {
    const picker: string[] = tagLines('    ', 'telixon-region-picker', regionPickerAttributes(config), false);
    picker[picker.length - 1] += '</telixon-region-picker>';
    lines.push(...picker);
  }
  lines.push('    <input id="phone" class="phone-field__input" type="tel" autocomplete="tel" />');
  lines.push('  </telixon-phone-field>');
  lines.push('</div>');
  return `${lines.join('\n')}\n`;
}

/** The same two lines in TypeScript and JavaScript, since the elements carry their own types. */
export function webComponentsScript(): string {
  return `import { installAllRegions } from '@telixon/core/all';
import { defineTelixonElements } from '@telixon/web-components';
import '@telixon/web-components/flags/flags.css';

installAllRegions();
defineTelixonElements();
`;
}

export function webComponentsStyles(config: PlaygroundConfig): string {
  const blocks: string[] = [FIELD_BASE_STYLES, INVALID_STYLES];
  if (config.picker) blocks.push(PICKER_ELEMENT_STYLES);
  return joinStyles(blocks);
}

export function webComponentsFiles(config: PlaygroundConfig, script: ScriptLanguage): readonly CodeFile[] {
  return [
    { name: 'index.html', language: 'html', code: webComponentsMarkup(config) },
    { name: scriptFileName('main', script), language: script, code: webComponentsScript() },
    { name: 'styles.css', language: 'css', code: webComponentsStyles(config) },
  ];
}

import {
  FIELD_BASE_STYLES,
  PICKER_ELEMENT_STYLES,
  attributeValue,
  inlineObject,
  joinStyles,
  quote,
  stringList,
  tagLines,
} from '../../code';
import type { CodeFile, PlaygroundConfig } from '../../models';
import { optionEntries } from '../shared';

const FLAGS_NOTE =
  '/* The flags stylesheet, @telixon/angular/flags/flags.css, sits among the styles of angular.json, where ng add puts it. */';

/**
 * The one file every form API shares, where the providers and the regions are installed once before
 * the application starts.
 */
export const ANGULAR_APP_CONFIG = `import { provideZonelessChangeDetection, type ApplicationConfig } from '@angular/core';
import { provideTelixon } from '@telixon/angular';
import { installAllRegions } from '@telixon/core/all';

installAllRegions();

export const appConfig: ApplicationConfig = {
  providers: [provideZonelessChangeDetection(), provideTelixon()],
};
`;

/** The read-only input belongs to the Signal Forms directive alone. */
export function angularReadonly(config: PlaygroundConfig): boolean {
  return config.formApi === 'signal' && config.readonly;
}

function pickerBindings(config: PlaygroundConfig): readonly string[] {
  const bindings: string[] = ['[for]="phone"'];
  if (config.prioritize.length > 0) bindings.push(attributeValue('[prioritize]', stringList(config.prioritize)));
  if (config.sort !== 'alphabetical') bindings.push(attributeValue('sort', config.sort));
  if (config.locale !== '') bindings.push(attributeValue('locale', config.locale));
  if (config.triggerLabel !== '') bindings.push(attributeValue('triggerLabel', config.triggerLabel));
  if (config.searchLabel !== '') bindings.push(attributeValue('searchLabel', config.searchLabel));
  if (config.emptyText !== '') bindings.push(attributeValue('emptyText', config.emptyText));
  if (!config.autoFocus) bindings.push('[autoFocus]="false"');
  return bindings;
}

function inputBindings(config: PlaygroundConfig): readonly string[] {
  const options: string = inlineObject(
    optionEntries(config, { initialValue: false, history: true, placeholder: true }),
  );
  const bindings: string[] = ['id="phone"', 'class="phone-field__input"', 'type="tel"', 'autocomplete="tel"'];
  switch (config.formApi) {
    case 'reactive':
      bindings.push(
        '#phone="telixonPhoneInput"',
        attributeValue('[telixonPhoneInput]', options),
        '[formControl]="control"',
      );
      break;
    case 'template':
      bindings.push(
        '#phone="telixonPhoneInput"',
        attributeValue('[telixonPhoneInput]', options),
        '[(ngModel)]="phoneNumber"',
      );
      if (config.required) bindings.push('required');
      if (config.disabled) bindings.push('[disabled]="true"');
      break;
    case 'signal':
      bindings.push(
        '#phone="telixonPhoneField"',
        attributeValue('[telixonPhoneField]', options),
        '[formField]="contactForm.phone"',
      );
      break;
  }
  bindings.push(`[placeholder]="phone.state()?.placeholder ?? ''"`);
  return bindings;
}

export function angularTemplate(config: PlaygroundConfig): string {
  const lines: string[] = [
    '<div class="phone-field">',
    '  <label class="phone-field__label" for="phone">Phone number</label>',
    '  <div class="phone-field__control">',
  ];
  if (config.picker) lines.push(...tagLines('    ', 'telixon-region-picker', pickerBindings(config), true));
  lines.push(...tagLines('    ', 'input', inputBindings(config), true));
  lines.push('  </div>', '</div>');
  return `${lines.join('\n')}\n`;
}

/** The value the form starts with, `null` for an empty field. */
function initialLiteral(config: PlaygroundConfig): string {
  return config.initialValue === '' ? 'null' : quote(config.initialValue);
}

function componentDecorator(imports: readonly string[]): readonly string[] {
  return [
    '@Component({',
    `  selector: 'app-contact',`,
    `  imports: [${imports.join(', ')}],`,
    `  templateUrl: './contact.html',`,
    `  styleUrl: './contact.css',`,
    '})',
  ];
}

function reactiveComponent(config: PlaygroundConfig, pickerImport: readonly string[]): readonly string[] {
  const formsImports: string[] = ['FormControl', 'ReactiveFormsModule'];
  if (config.required) formsImports.push('Validators');
  const state: string = config.disabled
    ? `{ value: ${initialLiteral(config)}, disabled: true }`
    : initialLiteral(config);
  const validators: string = config.required ? ', Validators.required' : '';
  return [
    `import { Component } from '@angular/core';`,
    `import { ${formsImports.join(', ')} } from '@angular/forms';`,
    `import { ${['TelixonPhoneInput', ...pickerImport].join(', ')} } from '@telixon/angular';`,
    '',
    ...componentDecorator(['ReactiveFormsModule', 'TelixonPhoneInput', ...pickerImport]),
    'export class Contact {',
    `  readonly control = new FormControl<string | null>(${state}${validators});`,
    '}',
  ];
}

function templateComponent(config: PlaygroundConfig, pickerImport: readonly string[]): readonly string[] {
  return [
    `import { Component } from '@angular/core';`,
    `import { FormsModule } from '@angular/forms';`,
    `import { ${['TelixonPhoneInput', ...pickerImport].join(', ')} } from '@telixon/angular';`,
    '',
    ...componentDecorator(['FormsModule', 'TelixonPhoneInput', ...pickerImport]),
    'export class Contact {',
    `  phoneNumber: string | null = ${initialLiteral(config)};`,
    '}',
  ];
}

function signalComponent(config: PlaygroundConfig, pickerImport: readonly string[]): readonly string[] {
  const rules: string[] = [];
  if (config.required) rules.push('required');
  if (config.disabled) rules.push('disabled');
  if (config.readonly) rules.push('readonly');
  const signalsImports: string[] = ['FormField', ...['form', ...rules].sort()];
  const lines: string[] = [
    `import { Component, signal } from '@angular/core';`,
    `import { ${signalsImports.join(', ')} } from '@angular/forms/signals';`,
    `import { ${['TelixonPhoneField', ...pickerImport].join(', ')} } from '@telixon/angular';`,
    '',
    ...componentDecorator(['FormField', 'TelixonPhoneField', ...pickerImport]),
    'export class Contact {',
    `  readonly model = signal<{ phone: string | null }>({ phone: ${initialLiteral(config)} });`,
  ];
  if (rules.length === 0) {
    lines.push('  readonly contactForm = form(this.model);');
  } else {
    lines.push('  readonly contactForm = form(this.model, (schema) => {');
    for (const rule of rules) lines.push(`    ${rule}(schema.phone);`);
    lines.push('  });');
  }
  lines.push('}');
  return lines;
}

export function angularComponent(config: PlaygroundConfig): string {
  const pickerImport: readonly string[] = config.picker ? ['TelixonRegionPicker'] : [];
  switch (config.formApi) {
    case 'reactive':
      return `${reactiveComponent(config, pickerImport).join('\n')}\n`;
    case 'template':
      return `${templateComponent(config, pickerImport).join('\n')}\n`;
    case 'signal':
      return `${signalComponent(config, pickerImport).join('\n')}\n`;
  }
}

export function angularStyles(config: PlaygroundConfig): string {
  const blocks: string[] = [FLAGS_NOTE, FIELD_BASE_STYLES];
  if (config.picker) blocks.push(PICKER_ELEMENT_STYLES);
  return joinStyles(blocks);
}

export function angularFiles(config: PlaygroundConfig): readonly CodeFile[] {
  return [
    { name: 'contact.ts', language: 'angular-ts', code: angularComponent(config) },
    { name: 'contact.html', language: 'angular-html', code: angularTemplate(config) },
    { name: 'contact.css', language: 'css', code: angularStyles(config) },
    { name: 'app.config.ts', language: 'typescript', code: ANGULAR_APP_CONFIG },
  ];
}

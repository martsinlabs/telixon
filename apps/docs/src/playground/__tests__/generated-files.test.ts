import { stripTypeScriptTypes } from 'node:module';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../constants';
import type { CodeFile, PlaygroundConfig, TechnologyModule } from '../models';
import { TECHNOLOGIES } from '../technologies';
import { angularComponent, angularTemplate } from '../technologies/angular/files';
import { coreScript } from '../technologies/core/files';
import { fieldOptions, optionEntries } from '../technologies/shared';
import {
  phoneFieldAttributes,
  regionPickerAttributes,
  webComponentsMarkup,
} from '../technologies/web-components/files';
import { webSdkMarkup, webSdkScript } from '../technologies/web-sdk/files';
import { CONFIG_MATRIX, RICH_CONFIG } from './config-matrix';

/** The code without any whitespace, which is what type stripping leaves different. */
const skeleton = (code: string): string => code.replace(/\s+/g, '');

const scriptTechnologies: readonly TechnologyModule[] = TECHNOLOGIES.filter((technology: TechnologyModule): boolean =>
  technology.scriptLanguages.includes('javascript'),
);

describe('the generated files', () => {
  it.each(scriptTechnologies.map((technology) => [technology.id, technology] as const))(
    'give %s a JavaScript file equal to its TypeScript file without the types',
    (_id, technology) => {
      for (const config of CONFIG_MATRIX) {
        const typescript: CodeFile | undefined = technology.files(config, 'typescript')[1];
        const javascript: CodeFile | undefined = technology.files(config, 'javascript')[1];
        expect(typescript?.language).toBe('typescript');
        expect(javascript?.language).toBe('javascript');
        const stripped: string = stripTypeScriptTypes(typescript?.code ?? '', { mode: 'strip' });
        expect(skeleton(stripped)).toBe(skeleton(javascript?.code ?? ''));
      }
    },
  );

  it.each(TECHNOLOGIES.map((technology) => [technology.id, technology] as const))(
    'end every file of %s with one newline',
    (_id, technology) => {
      for (const config of CONFIG_MATRIX) {
        for (const file of technology.files(config, 'typescript')) {
          expect(file.code.endsWith('\n')).toBe(true);
          expect(file.code.endsWith('\n\n')).toBe(false);
        }
      }
    },
  );

  it('writes the same option keys into the literal as the runtime options carry', () => {
    for (const config of CONFIG_MATRIX) {
      const literalKeys: string[] = optionEntries(config, {
        initialValue: false,
        history: true,
        placeholder: true,
      }).map(([key]) => key);
      expect(literalKeys).toEqual(Object.keys(fieldOptions(config)));
    }
  });
});

describe('the core files', () => {
  it('create the controller of the mode and apply the filters as calls', () => {
    const script: string = coreScript(RICH_CONFIG, 'typescript');
    expect(script).toContain('const controller = createInternationalInputController({');
    expect(script).toContain(`  display: { callingCodeInInput: false },`);
    expect(script).toContain('  strict: true,');
    expect(script).toContain(`  initialValue: '20 7946 0958',`);
    expect(script).toContain('  maxHistorySize: 50,');
    expect(script).toContain(`const regions: readonly RegionCode[] = ['GB', 'US', 'CA'];`);
    expect(script).toContain('controller.setRegionFilter(regions);');
    expect(script).toContain(`controller.setNumberTypeFilter(['MOBILE', 'FIXED_LINE']);`);
    expect(script).not.toContain('REGION_CODES');
  });

  it('list every region without a filter', () => {
    const script: string = coreScript({ ...RICH_CONFIG, mode: 'national', regionFilter: null }, 'javascript');
    expect(script).toContain(
      `import { REGION_CODES, createNationalInputController, getCallingCodeForRegion } from '@telixon/core';`,
    );
    expect(script).toContain('const regions = REGION_CODES;');
    expect(script).not.toContain('import type');
    expect(script).not.toContain('setRegionFilter');
  });
});

describe('the Web SDK files', () => {
  it('show the calling code on the trigger only while the input leaves it out', () => {
    const outside: PlaygroundConfig = { ...RICH_CONFIG, callingCodeInInput: false };
    expect(webSdkMarkup(outside)).toContain('<span class="phone-field__calling-code"></span>');
    expect(webSdkScript(outside, 'typescript')).toContain(
      "callingCode.textContent = selected === null ? '' : `+${selected.callingCode}`;",
    );
    const inside: PlaygroundConfig = { ...RICH_CONFIG, callingCodeInInput: true };
    expect(webSdkMarkup(inside)).not.toContain('phone-field__calling-code');
    expect(webSdkScript(inside, 'typescript')).not.toContain('phone-field__calling-code');
    expect(webSdkScript(inside, 'typescript')).not.toContain('callingCode.textContent');
  });

  it('drop the picker, its imports, and its popup when the panel turns it off', () => {
    const config: PlaygroundConfig = { ...RICH_CONFIG, picker: false };
    const markup: string = webSdkMarkup(config);
    expect(markup).not.toContain('phone-field__popup');
    expect(markup).not.toContain('phone-field__region');
    const script: string = webSdkScript(config, 'typescript');
    expect(script).toContain(`import { createPhoneInput } from '@telixon/web-sdk';`);
    expect(script).not.toContain('flagTransform');
    expect(script).not.toContain('createRegionList');
    expect(script).toContain("input.placeholder = phone.getState().placeholder ?? '';");
  });

  it('pass the filters to the field and to the list alike', () => {
    const script: string = webSdkScript(RICH_CONFIG, 'typescript');
    expect(script).toContain(`  regionFilter: ['GB', 'US', 'CA'],`);
    expect(script).toContain(`const regions = createRegionList({`);
    expect(script).toContain(`  prioritize: ['GB', 'US'],`);
    expect(script).toContain(`  sort: 'callingCode',`);
    expect(script).toContain(`  locale: 'en-GB',`);
    expect(script).toContain('  autoFocus: false,');
  });
});

describe('the Web Components files', () => {
  it('write an attribute for every option off its default', () => {
    expect(phoneFieldAttributes(RICH_CONFIG)).toEqual([
      'class="phone-field__control"',
      'default-region="GB"',
      'calling-code-in-input="false"',
      'strict',
      'region-filter="GB, US, CA"',
      'number-type-filter="MOBILE, FIXED_LINE"',
      'placeholder-number-type="MOBILE"',
      'value="20 7946 0958"',
      'required',
      'disabled',
      'readonly',
    ]);
    expect(regionPickerAttributes(RICH_CONFIG)).toEqual([
      'locale="en-GB"',
      'prioritize="GB, US"',
      'sort="callingCode"',
      'trigger-label="Pick a region"',
      'search-label="Find a region"',
      'empty-text="Nothing here"',
      'auto-focus="false"',
    ]);
  });

  it('write the defaults as the bare element', () => {
    expect(webComponentsMarkup({ ...DEFAULT_CONFIG, technology: 'web-components' })).toBe(`<div class="phone-field">
  <label class="phone-field__label" for="phone">Phone number</label>
  <telixon-phone-field class="phone-field__control" default-region="US" auto-placeholder>
    <telixon-region-picker></telixon-region-picker>
    <input id="phone" class="phone-field__input" type="tel" autocomplete="tel" />
  </telixon-phone-field>
</div>
`);
  });

  it('spell the plus prefix only next to a calling code in the input', () => {
    expect(phoneFieldAttributes({ ...RICH_CONFIG, callingCodeInInput: true, plusPrefix: 'fixed' })).toContain(
      'plus-prefix="fixed"',
    );
    expect(phoneFieldAttributes({ ...RICH_CONFIG, callingCodeInInput: false, plusPrefix: 'fixed' })).not.toContain(
      'plus-prefix="fixed"',
    );
    expect(phoneFieldAttributes({ ...RICH_CONFIG, mode: 'national' })).toContain('mode="national"');
  });
});

describe('the Angular files', () => {
  it('bind a reactive form through a control with the state and the validators of the panel', () => {
    const config: PlaygroundConfig = { ...RICH_CONFIG, formApi: 'reactive' };
    const component: string = angularComponent(config);
    expect(component).toContain(`import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';`);
    expect(component).toContain(
      `  readonly control = new FormControl<string | null>({ value: '20 7946 0958', disabled: true }, Validators.required);`,
    );
    const template: string = angularTemplate(config);
    expect(template).toContain('#phone="telixonPhoneInput"');
    expect(template).toContain('[formControl]="control"');
    expect(template).toContain(
      `[telixonPhoneInput]="{ mode: 'international', defaultRegion: 'GB', display: { callingCodeInInput: false }, strict: true, maxHistorySize: 50, regionFilter: ['GB', 'US', 'CA'], numberTypeFilter: ['MOBILE', 'FIXED_LINE'], placeholderNumberType: 'MOBILE' }"`,
    );
    expect(template).toContain(`[prioritize]="['GB', 'US']"`);
    expect(template).toContain('sort="callingCode"');
    expect(template).toContain('[autoFocus]="false"');
  });

  it('bind a template-driven form through ngModel with the attributes of the panel', () => {
    const config: PlaygroundConfig = { ...RICH_CONFIG, formApi: 'template' };
    expect(angularComponent(config)).toContain(`  phoneNumber: string | null = '20 7946 0958';`);
    const template: string = angularTemplate(config);
    expect(template).toContain('[(ngModel)]="phoneNumber"');
    expect(template).toContain('      required\n');
    expect(template).toContain('[disabled]="true"');
  });

  it('bind a Signal Form through the schema rules of the panel', () => {
    const component: string = angularComponent(RICH_CONFIG);
    expect(component).toContain(
      `import { FormField, disabled, form, readonly, required } from '@angular/forms/signals';`,
    );
    expect(component).toContain('    required(schema.phone);');
    expect(component).toContain('    disabled(schema.phone);');
    expect(component).toContain('    readonly(schema.phone);');
    expect(angularTemplate(RICH_CONFIG)).toContain('[formField]="contactForm.phone"');
    const plain: string = angularComponent({ ...RICH_CONFIG, required: false, disabled: false, readonly: false });
    expect(plain).toContain('  readonly contactForm = form(this.model);');
  });

  it('leave the picker out of the imports when the panel turns it off', () => {
    const component: string = angularComponent({ ...RICH_CONFIG, picker: false });
    expect(component).not.toContain('TelixonRegionPicker');
    expect(angularTemplate({ ...RICH_CONFIG, picker: false })).not.toContain('telixon-region-picker');
  });
});

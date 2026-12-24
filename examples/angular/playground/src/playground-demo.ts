import { Component, input, output } from '@angular/core';
import type { PhoneInput } from '@telixon/web-sdk';
import type { FormApi, PhoneOptions, PickerSettings } from './models';
import { ReactiveContact } from './reactive-contact';
import { SignalContact } from './signal-contact';
import { TemplateContact } from './template-contact';

/**
 * The element the playground embeds. Its inputs are the properties the playground sets. Its
 * outputs reach the playground as DOM events of the same names. The form API picks the component,
 * each of which is the field on one of the three form APIs.
 */
@Component({
  selector: 'app-playground-demo',
  imports: [ReactiveContact, SignalContact, TemplateContact],
  template: `
    @switch (formApi()) {
      @case ('template') {
        <app-template-contact
          [options]="options()"
          [picker]="picker()"
          [required]="required()"
          [disabled]="disabled()"
          [initialValue]="initialValue()"
          (phoneReady)="phoneReady.emit($event)"
          (valueChange)="valueChange.emit($event)"
        />
      }
      @case ('signal') {
        <app-signal-contact
          [options]="options()"
          [picker]="picker()"
          [required]="required()"
          [disabled]="disabled()"
          [readonly]="readonly()"
          [initialValue]="initialValue()"
          (phoneReady)="phoneReady.emit($event)"
          (valueChange)="valueChange.emit($event)"
        />
      }
      @default {
        <app-reactive-contact
          [options]="options()"
          [picker]="picker()"
          [required]="required()"
          [disabled]="disabled()"
          [initialValue]="initialValue()"
          (phoneReady)="phoneReady.emit($event)"
          (valueChange)="valueChange.emit($event)"
        />
      }
    }
  `,
})
export class PlaygroundDemo {
  readonly options = input<PhoneOptions>({ mode: 'international' });
  readonly formApi = input<FormApi>('reactive');
  readonly picker = input<PickerSettings | null>(null);
  readonly required = input(false);
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly initialValue = input<string | null>(null);

  /** The web-sdk widget behind the field, once it exists and again whenever the directive makes a new one. */
  readonly phoneReady = output<PhoneInput>();

  /** The value the form holds, the number in E.164 while it is valid and `null` otherwise. */
  readonly valueChange = output<string | null>();
}

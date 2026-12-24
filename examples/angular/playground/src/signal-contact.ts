import { Component, effect, inject, input, LOCALE_ID, output, signal, viewChild, type OnInit } from '@angular/core';
import { disabled, form, FormField, readonly, required } from '@angular/forms/signals';
import { TelixonPhoneField, TelixonRegionPicker } from '@telixon/angular';
import type { PhoneInput } from '@telixon/web-sdk';
import type { PhoneOptions, PickerSettings } from './models';

/** The field on a Signal Form, through `[formField]`. */
@Component({
  selector: 'app-signal-contact',
  imports: [FormField, TelixonPhoneField, TelixonRegionPicker],
  templateUrl: './signal-contact.html',
  styleUrl: './contact.css',
})
export class SignalContact implements OnInit {
  readonly options = input.required<PhoneOptions>();
  readonly picker = input.required<PickerSettings | null>();
  readonly required = input.required<boolean>();
  readonly disabled = input.required<boolean>();
  readonly readonly = input.required<boolean>();
  readonly initialValue = input.required<string | null>();
  readonly phoneReady = output<PhoneInput>();
  readonly valueChange = output<string | null>();

  protected readonly localeId: string = inject(LOCALE_ID);
  readonly model = signal<{ phone: string | null }>({ phone: null });
  readonly contactForm = form(this.model, (schema) => {
    required(schema.phone, { when: () => this.required() });
    disabled(schema.phone, () => this.disabled());
    readonly(schema.phone, () => this.readonly());
  });

  private readonly field = viewChild(TelixonPhoneField);

  constructor() {
    effect(() => {
      const phone = this.field()?.phone() ?? null;
      if (phone !== null) this.phoneReady.emit(phone);
    });
    effect(() => this.valueChange.emit(this.model().phone));
  }

  ngOnInit(): void {
    this.model.set({ phone: this.initialValue() });
  }
}

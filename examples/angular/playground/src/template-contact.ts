import { Component, effect, inject, input, LOCALE_ID, output, viewChild, type OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TelixonPhoneInput, TelixonRegionPicker } from '@telixon/angular';
import type { PhoneInput } from '@telixon/web-sdk';
import type { PhoneOptions, PickerSettings } from './models';

/** The field on a template-driven form, through `ngModel`. */
@Component({
  selector: 'app-template-contact',
  imports: [FormsModule, TelixonPhoneInput, TelixonRegionPicker],
  templateUrl: './template-contact.html',
  styleUrl: './contact.css',
})
export class TemplateContact implements OnInit {
  readonly options = input.required<PhoneOptions>();
  readonly picker = input.required<PickerSettings | null>();
  readonly required = input.required<boolean>();
  readonly disabled = input.required<boolean>();
  readonly initialValue = input.required<string | null>();
  readonly phoneReady = output<PhoneInput>();
  readonly valueChange = output<string | null>();

  protected readonly localeId: string = inject(LOCALE_ID);
  phoneNumber: string | null = null;

  private readonly field = viewChild(TelixonPhoneInput);

  constructor() {
    effect(() => {
      const phone = this.field()?.phone() ?? null;
      if (phone !== null) this.phoneReady.emit(phone);
    });
  }

  ngOnInit(): void {
    this.phoneNumber = this.initialValue();
    this.valueChange.emit(this.phoneNumber);
  }

  update(value: string | null): void {
    this.phoneNumber = value;
    this.valueChange.emit(value);
  }
}

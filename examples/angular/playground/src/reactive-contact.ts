import { Component, effect, inject, input, LOCALE_ID, output, viewChild, type OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TelixonPhoneInput, TelixonRegionPicker } from '@telixon/angular';
import type { PhoneInput } from '@telixon/web-sdk';
import type { PhoneOptions, PickerSettings } from './models';

/** The field on a reactive form, through `[formControl]`. */
@Component({
  selector: 'app-reactive-contact',
  imports: [ReactiveFormsModule, TelixonPhoneInput, TelixonRegionPicker],
  templateUrl: './reactive-contact.html',
  styleUrl: './contact.css',
})
export class ReactiveContact implements OnInit {
  readonly options = input.required<PhoneOptions>();
  readonly picker = input.required<PickerSettings | null>();
  readonly required = input.required<boolean>();
  readonly disabled = input.required<boolean>();
  readonly initialValue = input.required<string | null>();
  readonly phoneReady = output<PhoneInput>();
  readonly valueChange = output<string | null>();

  protected readonly localeId: string = inject(LOCALE_ID);
  readonly control = new FormControl<string | null>(null);

  private readonly field = viewChild(TelixonPhoneInput);

  constructor() {
    effect(() => {
      const phone = this.field()?.phone() ?? null;
      if (phone !== null) this.phoneReady.emit(phone);
    });
    this.control.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => this.valueChange.emit(value));
  }

  // The inputs stand for the whole life of the element, which the playground makes anew on every change.
  ngOnInit(): void {
    if (this.required()) this.control.addValidators(Validators.required);
    if (this.disabled()) this.control.disable();
    this.control.setValue(this.initialValue());
    this.valueChange.emit(this.control.value);
  }
}

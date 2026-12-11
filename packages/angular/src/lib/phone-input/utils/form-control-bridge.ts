import { signal, type Renderer2, type Signal, type WritableSignal } from '@angular/core';
import type { PhoneNumber, ValidationError } from '@telixon/core';
import { createPhoneInput, type PhoneInput, type PhoneInputState } from '@telixon/web-sdk';
import type { TelixonPhoneInputOptions } from '../models';
import { formError } from './form-error';
import { formValue } from './form-value';
import { requiresRebuild } from './requires-rebuild';
import { sameValidationError } from './same-validation-error';
import { toWidgetWrite, type WidgetWrite } from './widget-write';

export type FormControlBridgeOptions = {
  element: HTMLInputElement;
  renderer: Renderer2;
  /** Gets the form value on every edit and whenever new options change it. A write from the form never reaches it. */
  onValue: (value: string | null) => void;
  /** Called when the error changes. `formValidates` tells whether a classic control validates this state on its own. */
  onErrorChange: (formValidates: boolean) => void;
};

/** A web-sdk phone input kept in step with the callbacks of an Angular form control. */
export type FormControlBridge = {
  /** The widget, `null` before `attach` and after `destroy`. */
  readonly phone: Signal<PhoneInput | null>;
  /** The latest state the widget reported, `null` before `attach`. */
  readonly state: Signal<PhoneInputState | null>;
  /** Create the widget over the element's current text. A no-op once one exists or after `destroy`. */
  attach(options: TelixonPhoneInputOptions): void;
  /** Apply new options, through the widget's setters where it has them and with a new widget otherwise. */
  update(options: TelixonPhoneInputOptions): void;
  /** Show text the form holds. */
  write(text: string | null): void;
  /** The error the form sees, `null` while no widget exists. */
  error(): ValidationError | null;
  /** Destroy the widget. Idempotent. */
  destroy(): void;
};

// The cause of a widget state. An edit reports a changed text, while new options report a changed value.
// A write is validated by the form itself, while text written before the widget existed was validated against none.
type Reporting = 'edit' | 'options' | 'write' | 'seed';

export function createFormControlBridge(options: FormControlBridgeOptions): FormControlBridge {
  const { element, renderer, onValue, onErrorChange } = options;

  const phone: WritableSignal<PhoneInput | null> = signal(null);
  const state: WritableSignal<PhoneInputState | null> = signal(null);
  let unsubscribe: (() => void) | null = null;
  let appliedOptions: TelixonPhoneInputOptions | null = null;
  let heldValue: string | null = null;
  let heldError: ValidationError | null = null;
  let heldText: string | null = null;
  let writtenText: string | null = null;
  let reporting: Reporting = 'edit';
  let isDestroyed: boolean = false;

  function sync(widget: PhoneInput, widgetState: PhoneInputState): void {
    state.set(widgetState);
    // A calling code not installed yet leaves the number without a verdict, with no value and no error.
    const phoneNumber: PhoneNumber | null = widgetState.pendingCallingCode === null ? widget.getPhoneNumber() : null;
    const nextValue: string | null = phoneNumber === null ? null : formValue(phoneNumber);
    const nextError: ValidationError | null = phoneNumber === null ? null : formError(phoneNumber);
    const valueChanged: boolean = nextValue !== heldValue;
    const errorChanged: boolean = !sameValidationError(heldError, nextError);
    const textChanged: boolean = widgetState.value !== heldText;
    heldValue = nextValue;
    heldError = nextError;
    heldText = widgetState.value;

    // A classic control validates a value it wrote itself, while a Signal Form relies on the error callback.
    if (reporting === 'write') {
      if (errorChanged) onErrorChange(true);
      return;
    }
    const isEdit: boolean = reporting === 'edit' && (textChanged || valueChanged);
    const isNewValue: boolean = reporting === 'options' && valueChanged;
    // The value goes first, which marks the control dirty. A classic control validates it on its own.
    const handedValue: boolean = isEdit || isNewValue;
    if (handedValue) onValue(nextValue);
    if (errorChanged) onErrorChange(handedValue);
  }

  function create(nextOptions: TelixonPhoneInputOptions): PhoneInput {
    const widget: PhoneInput = createPhoneInput({ ...nextOptions, input: element });
    appliedOptions = nextOptions;
    unsubscribe = widget.subscribe((widgetState: PhoneInputState): void => sync(widget, widgetState));
    phone.set(widget);
    return widget;
  }

  function show(widget: PhoneInput, text: string, options: TelixonPhoneInputOptions): void {
    const write: WidgetWrite = toWidgetWrite(text, options);
    if (write.region !== null) widget.setRegion(write.region);
    widget.setValue(write.text);
  }

  function teardown(): void {
    unsubscribe?.();
    unsubscribe = null;
    phone()?.destroy();
    phone.set(null);
  }

  function withReporting(mode: Reporting, run: () => void): void {
    const previous: Reporting = reporting;
    reporting = mode;
    try {
      run();
    } finally {
      reporting = previous;
    }
  }

  // Several widget calls reach the form as their sum, reported once under `mode`.
  function build(mode: Reporting, nextOptions: TelixonPhoneInputOptions, text: string | null): void {
    const held = { value: heldValue, error: heldError, text: heldText };
    withReporting('write', () => {
      const widget: PhoneInput = create(nextOptions);
      if (text === null) return;
      show(widget, text, nextOptions);
      widget.clearHistory();
    });
    heldValue = held.value;
    heldError = held.error;
    heldText = held.text;

    const widget: PhoneInput | null = phone();
    if (widget !== null) withReporting(mode, () => sync(widget, widget.getState()));
  }

  function rebuild(widget: PhoneInput, nextOptions: TelixonPhoneInputOptions): void {
    const phoneNumber: PhoneNumber | null =
      widget.getState().pendingCallingCode === null ? widget.getPhoneNumber() : null;
    // A valid number moves over whole, whatever the new options show. Other text stays for the new widget to read, as do digits of a calling code not installed yet.
    const carried: string | null = phoneNumber !== null && phoneNumber.isValid() ? phoneNumber.formatE164() : null;
    // Without national digits the field holds a calling code at most, which the new options seed again.
    const startsOver: boolean = carried !== null || (phoneNumber !== null && phoneNumber.getNationalNumber() === '');
    teardown();
    if (startsOver) renderer.setProperty(element, 'value', '');
    build('options', nextOptions, carried);
  }

  return {
    phone: phone.asReadonly(),
    state: state.asReadonly(),

    attach(nextOptions: TelixonPhoneInputOptions): void {
      if (isDestroyed || phone() !== null) return;
      // A field still holding exactly what the form wrote tells the form nothing new about its value.
      const written: string | null = writtenText !== null && element.value === writtenText ? writtenText : null;
      writtenText = null;
      if (written === null) {
        build('edit', nextOptions, null);
        return;
      }
      // The widget takes the written number through `show`, the same way as a later write.
      renderer.setProperty(element, 'value', '');
      build('seed', nextOptions, written === '' ? null : written);
    },

    update(nextOptions: TelixonPhoneInputOptions): void {
      const widget: PhoneInput | null = phone();
      // Before the widget exists, attach reads the latest options on its own.
      if (widget === null || appliedOptions === null) return;
      const previousOptions: TelixonPhoneInputOptions = appliedOptions;
      withReporting('options', () => {
        if (requiresRebuild(previousOptions, nextOptions)) {
          rebuild(widget, nextOptions);
          return;
        }
        appliedOptions = nextOptions;
        widget.setRegionFilter(nextOptions.regionFilter ?? null);
        widget.setNumberTypeFilter(nextOptions.numberTypeFilter ?? null);
      });
    },

    write(text: string | null): void {
      const shown: string = text ?? '';
      const widget: PhoneInput | null = phone();
      if (widget === null) {
        // A control starting without a value writes null before the widget exists. Any text in the input at that point came from the user before hydration, since the form has written nothing yet. Leave it in place, which lets attach() read it as an edit and hand the number to the form.
        if (text === null && writtenText === null && element.value !== '') return;
        writtenText = shown;
        renderer.setProperty(element, 'value', shown);
        return;
      }
      const options: TelixonPhoneInputOptions | null = appliedOptions;
      if (options !== null) withReporting('write', () => show(widget, shown, options));
    },

    error(): ValidationError | null {
      return heldError;
    },

    destroy(): void {
      if (isDestroyed) return;
      isDestroyed = true;
      teardown();
    },
  };
}

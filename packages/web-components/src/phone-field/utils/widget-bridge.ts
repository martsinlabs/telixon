import type { PhoneNumber, ValidationError } from '@telixon/core';
import { createPhoneInput, type PhoneInput, type PhoneInputState } from '@telixon/web-sdk';
import type { TelixonPhoneFieldOptions } from '../models';
import { formError } from './form-error';
import { formValue } from './form-value';
import { requiresRebuild } from './requires-rebuild';
import { toWidgetWrite, valueWrite, type WidgetWrite } from './widget-write';

/** What the widget reports after a change, read together by the element. */
export type WidgetReport = {
  readonly state: PhoneInputState;
  /** The number in E.164 while it is valid and `null` otherwise. */
  readonly value: string | null;
  /** The fault of an invalid number, `null` while the number is valid or holds no digits. */
  readonly fault: ValidationError | null;
};

export type WidgetBridgeOptions = {
  element: HTMLInputElement;
  /** Gets every state the widget reports, with the value and the fault it stands for. */
  onReport: (report: WidgetReport) => void;
  /** Gets the value whenever an edit or new options change it. A written value never reaches it. */
  onValueChange: (value: string | null) => void;
  /** Gets the widget when the bridge creates one and `null` when it destroys one. */
  onWidget: (phone: PhoneInput | null) => void;
};

/** A web-sdk phone input kept in step with the element it belongs to. */
export type WidgetBridge = {
  /** The widget, `null` before `attach` and after `destroy`. */
  phone(): PhoneInput | null;
  /** The latest state the widget reported, `null` before `attach`. */
  state(): PhoneInputState | null;
  /** The latest value, `null` before `attach` and while the number is not valid. */
  value(): string | null;
  /** The latest fault, `null` before `attach` and while the number is valid. */
  fault(): ValidationError | null;
  /** Create the widget over the element's current text. A no-op once one exists or after `destroy`. */
  attach(options: TelixonPhoneFieldOptions): void;
  /** Apply new options, through the widget's setters where it has them and with a new widget otherwise. */
  update(options: TelixonPhoneFieldOptions): void;
  /** Show a value from the page, or text and region restored by the form. */
  write(write: WidgetWrite): void;
  /** Destroy the widget. Idempotent. */
  destroy(): void;
};

// Why a widget state exists. An edit or new options may change the value, while a write from the page and the seed before the widget existed never report one.
type Reporting = 'edit' | 'options' | 'write' | 'seed';

export function createWidgetBridge(options: WidgetBridgeOptions): WidgetBridge {
  const { element, onReport, onValueChange, onWidget } = options;

  let phone: PhoneInput | null = null;
  let state: PhoneInputState | null = null;
  let unsubscribe: (() => void) | null = null;
  let appliedOptions: TelixonPhoneFieldOptions | null = null;
  let heldValue: string | null = null;
  let heldFault: ValidationError | null = null;
  let written: WidgetWrite | null = null;
  let reporting: Reporting = 'edit';
  let isDestroyed: boolean = false;

  function sync(widget: PhoneInput, widgetState: PhoneInputState): void {
    state = widgetState;
    // A calling code not installed yet leaves the number without a verdict, with no value and no fault.
    const phoneNumber: PhoneNumber | null = widgetState.pendingCallingCode === null ? widget.getPhoneNumber() : null;
    const nextValue: string | null = phoneNumber === null ? null : formValue(phoneNumber);
    const nextFault: ValidationError | null = phoneNumber === null ? null : formError(phoneNumber);
    const valueChanged: boolean = nextValue !== heldValue;
    heldValue = nextValue;
    heldFault = nextFault;
    onReport({ state: widgetState, value: nextValue, fault: nextFault });

    // A written value is the page's own, which the page hears nothing about.
    if (reporting === 'write' || reporting === 'seed' || !valueChanged) return;
    onValueChange(nextValue);
  }

  function create(nextOptions: TelixonPhoneFieldOptions): PhoneInput {
    const widget: PhoneInput = createPhoneInput({ ...nextOptions, input: element });
    appliedOptions = nextOptions;
    unsubscribe = widget.subscribe((widgetState: PhoneInputState): void => sync(widget, widgetState));
    phone = widget;
    onWidget(widget);
    return widget;
  }

  function show(widget: PhoneInput, write: WidgetWrite, widgetOptions: TelixonPhoneFieldOptions): void {
    const read: WidgetWrite = toWidgetWrite(write, widgetOptions);
    if (read.region !== null) widget.setRegion(read.region);
    widget.setValue(read.text);
  }

  function teardown(): void {
    unsubscribe?.();
    unsubscribe = null;
    const widget: PhoneInput | null = phone;
    phone = null;
    if (widget === null) return;
    widget.destroy();
    onWidget(null);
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

  // Several widget calls reach the element as their sum, reported once under `mode`.
  function build(mode: Reporting, nextOptions: TelixonPhoneFieldOptions, write: WidgetWrite | null): void {
    const held = { value: heldValue, fault: heldFault };
    withReporting('write', () => {
      const widget: PhoneInput = create(nextOptions);
      if (write === null) return;
      show(widget, write, nextOptions);
      widget.clearHistory();
    });
    heldValue = held.value;
    heldFault = held.fault;

    const widget: PhoneInput | null = phone;
    if (widget !== null) withReporting(mode, () => sync(widget, widget.getState()));
  }

  function rebuild(widget: PhoneInput, nextOptions: TelixonPhoneFieldOptions): void {
    const phoneNumber: PhoneNumber | null =
      widget.getState().pendingCallingCode === null ? widget.getPhoneNumber() : null;
    // A valid number moves over whole, whatever the new options show. Other text stays for the new widget to read, as do digits of a calling code not installed yet.
    const carried: string | null = phoneNumber !== null && phoneNumber.isValid() ? phoneNumber.formatE164() : null;
    // Without national digits the field holds a calling code at most, which the new options seed again.
    const startsOver: boolean = carried !== null || (phoneNumber !== null && phoneNumber.getNationalNumber() === '');
    teardown();
    if (startsOver) element.value = '';
    build('options', nextOptions, carried === null ? null : valueWrite(carried));
  }

  return {
    phone: (): PhoneInput | null => phone,
    state: (): PhoneInputState | null => state,
    value: (): string | null => heldValue,
    fault: (): ValidationError | null => heldFault,

    attach(nextOptions: TelixonPhoneFieldOptions): void {
      if (isDestroyed || phone !== null) return;
      // A field still holding exactly what was written tells the element nothing new about its value.
      const seed: WidgetWrite | null = written !== null && element.value === written.text ? written : null;
      written = null;
      if (seed === null) {
        build('edit', nextOptions, null);
        return;
      }
      // The written number goes in through `show`, the same way a later write would. An empty write without a region has nothing to show, while one with a region still moves the widget to that region.
      element.value = '';
      build('seed', nextOptions, seed.region === null && seed.text === '' ? null : seed);
    },

    update(nextOptions: TelixonPhoneFieldOptions): void {
      const widget: PhoneInput | null = phone;
      // Before the widget exists, attach reads the latest options on its own.
      if (widget === null || appliedOptions === null) return;
      const previousOptions: TelixonPhoneFieldOptions = appliedOptions;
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

    write(write: WidgetWrite): void {
      const widget: PhoneInput | null = phone;
      if (widget === null) {
        written = write;
        element.value = write.text;
        return;
      }
      const widgetOptions: TelixonPhoneFieldOptions | null = appliedOptions;
      if (widgetOptions !== null) withReporting('write', () => show(widget, write, widgetOptions));
    },

    destroy(): void {
      if (isDestroyed) return;
      isDestroyed = true;
      teardown();
    },
  };
}

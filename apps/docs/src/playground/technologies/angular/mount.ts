import type { PhoneInput } from '@telixon/web-sdk';
import { PICKER_EMPTY_TEXT, PICKER_SEARCH_LABEL, PICKER_TRIGGER_LABEL } from '../../constants';
import type { FieldHandle, FieldReadout, PlaygroundConfig } from '../../models';
import { fieldOptions, readPhoneInput } from '../shared';
import { DEMO_TAG, PHONE_READY_EVENT, VALUE_CHANGE_EVENT } from './constants';
import { angularReadonly } from './files';
import { openDemoFrame, type DemoFrame } from './frame';
import type { AngularDemoProperties, AngularPickerSettings } from './models';

const PHONE_INPUT_METHODS: readonly string[] = [
  'subscribe',
  'getState',
  'getPhoneNumber',
  'canUndo',
  'canRedo',
  'undo',
  'redo',
];

const EMPTY_READOUT: FieldReadout = Object.freeze({
  value: '',
  selectionStart: 0,
  selectionEnd: 0,
  region: null,
  pendingCallingCode: null,
  number: null,
  formValue: null,
});

/** The demo's phone input arrives through an event, from the Angular bundle's own copy of the Web SDK. */
function isPhoneInput(value: unknown): value is PhoneInput {
  if (typeof value !== 'object' || value === null) return false;
  return PHONE_INPUT_METHODS.every((method: string): boolean => typeof Reflect.get(value, method) === 'function');
}

/** The payload of an event from the frame, whose `CustomEvent` is a class of the frame's own realm. */
function detailOf(event: Event): unknown {
  return Reflect.get(event, 'detail');
}

function pickerSettings(config: PlaygroundConfig): AngularPickerSettings | null {
  if (!config.picker) return null;
  return {
    prioritize: config.prioritize,
    sort: config.sort,
    locale: config.locale === '' ? null : config.locale,
    triggerLabel: config.triggerLabel === '' ? PICKER_TRIGGER_LABEL : config.triggerLabel,
    searchLabel: config.searchLabel === '' ? PICKER_SEARCH_LABEL : config.searchLabel,
    emptyText: config.emptyText === '' ? PICKER_EMPTY_TEXT : config.emptyText,
    autoFocus: config.autoFocus,
  };
}

function demoProperties(config: PlaygroundConfig): AngularDemoProperties {
  return {
    options: fieldOptions(config),
    formApi: config.formApi,
    picker: pickerSettings(config),
    required: config.required,
    disabled: config.disabled,
    readonly: angularReadonly(config),
    initialValue: config.initialValue === '' ? null : config.initialValue,
  };
}

/** Runs the Angular field inside the demo element in its own frame, set up through its properties. */
export async function mountAngularField(container: HTMLElement, config: PlaygroundConfig): Promise<FieldHandle> {
  const frame: DemoFrame = await openDemoFrame(container);
  const demo: HTMLElement = frame.document.createElement(DEMO_TAG);
  const listeners = new Set<() => void>();
  let phone: PhoneInput | null = null;
  let unsubscribePhone: () => void = (): void => undefined;
  let formValue: string | null = null;

  const notify = (): void => {
    for (const listener of listeners) listener();
  };

  // The handle comes back once the widget is up, which lets the page put the field on show with its readout ready.
  let resolveReady: () => void = (): void => undefined;
  const ready = new Promise<void>((resolve: () => void): void => {
    resolveReady = resolve;
  });

  demo.addEventListener(PHONE_READY_EVENT, (event: Event): void => {
    const detail: unknown = detailOf(event);
    if (!isPhoneInput(detail)) return;
    unsubscribePhone();
    phone = detail;
    unsubscribePhone = detail.subscribe(notify);
    notify();
    resolveReady();
  });

  demo.addEventListener(VALUE_CHANGE_EVENT, (event: Event): void => {
    const detail: unknown = detailOf(event);
    formValue = typeof detail === 'string' ? detail : null;
    notify();
  });

  Object.assign(demo, demoProperties(config));
  frame.body.replaceChildren(demo);
  await ready;

  return {
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return (): void => {
        listeners.delete(listener);
      };
    },
    readout: (): FieldReadout => (phone === null ? EMPTY_READOUT : { ...readPhoneInput(phone), formValue }),
    canUndo: (): boolean => phone?.canUndo() ?? false,
    canRedo: (): boolean => phone?.canRedo() ?? false,
    undo: (): void => phone?.undo(),
    redo: (): void => phone?.redo(),
    destroy: (): void => {
      unsubscribePhone();
      listeners.clear();
      demo.remove();
    },
  };
}

import type { InputController, InputState, RegionCode } from '@telixon/core';
import {
  REGION_CODES,
  createInternationalInputController,
  createNationalInputController,
  getCallingCodeForRegion,
} from '@telixon/core';
import type { FieldHandle, FieldReadout, PlaygroundConfig } from '../../models';
import { mountMarkup, requireElement } from '../shared';
import { coreMarkup, coreStyles } from './files';

function createController(config: PlaygroundConfig): InputController {
  const shared = {
    defaultRegion: config.defaultRegion,
    ...(config.strict ? { strict: true } : {}),
    ...(config.initialValue === '' ? {} : { initialValue: config.initialValue }),
    ...(config.maxHistorySize === null ? {} : { maxHistorySize: config.maxHistorySize }),
  };
  if (config.mode === 'national') return createNationalInputController(shared);
  if (config.callingCodeInInput) {
    return createInternationalInputController({
      ...shared,
      display: { callingCodeInInput: true, plusPrefix: config.plusPrefix },
    });
  }
  return createInternationalInputController({ ...shared, display: { callingCodeInInput: false } });
}

/** Runs the core field the way `main.ts` of the Core tab does, on the markup and the stylesheet it shows. */
export function mountCoreField(container: HTMLElement, config: PlaygroundConfig): Promise<FieldHandle> {
  const unmount: () => void = mountMarkup(container, coreMarkup(), coreStyles());
  const input: HTMLInputElement = requireElement(container, '#phone', HTMLInputElement);
  const select: HTMLSelectElement = requireElement(container, '.phone-field__region', HTMLSelectElement);

  const controller: InputController = createController(config);
  const regions: readonly RegionCode[] = config.regionFilter ?? REGION_CODES;
  if (config.regionFilter !== null) controller.setRegionFilter(regions);
  if (config.numberTypeFilter !== null) controller.setNumberTypeFilter(config.numberTypeFilter);

  for (const region of regions) {
    select.add(new Option(`${region} +${getCallingCodeForRegion(region)}`, region));
  }

  const listeners = new Set<() => void>();
  const apply = (state: InputState): void => {
    input.value = state.value;
    input.setSelectionRange(state.selectionStart, state.selectionEnd);
    if (state.region !== null) select.value = state.region;
    for (const listener of listeners) listener();
  };

  apply(controller.currentState);

  const onBeforeInput = (event: InputEvent): void => {
    event.preventDefault();
    const value: string = input.value;
    const start: number = input.selectionStart ?? 0;
    const end: number = input.selectionEnd ?? 0;

    if (event.inputType === 'deleteContentBackward') {
      apply(controller.deleteBackward(value, start, end));
    } else if (event.inputType === 'deleteContentForward') {
      apply(controller.deleteForward(value, start, end));
    } else {
      const text: string = event.data ?? event.dataTransfer?.getData('text') ?? '';
      apply(controller.insert(value, text, start, end));
    }
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (!event.metaKey && !event.ctrlKey) return;
    const key: string = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    event.preventDefault();
    const isRedo: boolean = (key === 'z' && event.shiftKey) || key === 'y';
    apply(isRedo ? controller.redo() : controller.undo());
  };

  const onRegionChange = (): void => {
    apply(controller.setRegion(regions[select.selectedIndex]));
  };

  input.addEventListener('beforeinput', onBeforeInput);
  input.addEventListener('keydown', onKeyDown);
  select.addEventListener('change', onRegionChange);

  const handle: FieldHandle = {
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return (): void => {
        listeners.delete(listener);
      };
    },
    readout: (): FieldReadout => {
      const state: InputState = controller.currentState;
      return {
        value: state.value,
        selectionStart: state.selectionStart,
        selectionEnd: state.selectionEnd,
        region: state.region,
        pendingCallingCode: state.pendingCallingCode,
        number: state.pendingCallingCode === null ? controller.getPhoneNumber() : null,
      };
    },
    canUndo: (): boolean => controller.canUndo,
    canRedo: (): boolean => controller.canRedo,
    undo: (): void => apply(controller.undo()),
    redo: (): void => apply(controller.redo()),
    destroy: (): void => {
      input.removeEventListener('beforeinput', onBeforeInput);
      input.removeEventListener('keydown', onKeyDown);
      select.removeEventListener('change', onRegionChange);
      listeners.clear();
      unmount();
    },
  };
  return Promise.resolve(handle);
}

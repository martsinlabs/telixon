import type {
  PhoneInput,
  PhoneInputState,
  RegionList,
  RegionListOptions,
  RegionOption,
  RegionPicker,
  RegionPickerAttachment,
} from '@telixon/web-sdk';
import { attachRegionPicker, createPhoneInput, createRegionList, createRegionPicker } from '@telixon/web-sdk';
import { flagTransform } from '@telixon/web-sdk/flags';
import type { FieldHandle, PlaygroundConfig } from '../../models';
import { mountMarkup, phoneInputHistory, phoneInputOptions, readPhoneInput, requireElement } from '../shared';
import { triggerShowsCallingCode, webSdkMarkup, webSdkStyles } from './files';

/** The options of the region list, built the way `regionListEntries` writes them. */
function regionListOptions(config: PlaygroundConfig): RegionListOptions {
  return {
    ...(config.regionFilter === null ? {} : { regionFilter: config.regionFilter }),
    ...(config.numberTypeFilter === null ? {} : { numberTypeFilter: config.numberTypeFilter }),
    ...(config.prioritize.length === 0 ? {} : { prioritize: config.prioritize }),
    ...(config.sort === 'alphabetical' ? {} : { sort: config.sort }),
    ...(config.locale === '' ? {} : { locale: config.locale }),
  };
}

function renderOption(option: RegionOption): HTMLElement {
  const row: HTMLLIElement = document.createElement('li');
  const cell: HTMLSpanElement = document.createElement('span');
  cell.className = 'tlx-flag';
  cell.setAttribute('aria-hidden', 'true');
  const image: HTMLSpanElement = document.createElement('span');
  image.className = 'tlx-flag__image';
  image.style.transform = flagTransform(option.region);
  cell.append(image);
  const name: HTMLSpanElement = document.createElement('span');
  name.className = 'phone-field__option-name';
  name.textContent = option.displayName;
  const code: HTMLSpanElement = document.createElement('span');
  code.className = 'phone-field__option-calling-code';
  code.textContent = `+${option.callingCode}`;
  row.append(cell, name, code);
  return row;
}

function renderEmpty(): HTMLElement {
  const row: HTMLLIElement = document.createElement('li');
  row.className = 'phone-field__empty';
  row.textContent = 'No matches';
  return row;
}

interface PickerParts {
  readonly attachment: RegionPickerAttachment;
  readonly picker: RegionPicker;
  readonly regions: RegionList;
}

function mountPicker(
  container: HTMLElement,
  config: PlaygroundConfig,
  phone: PhoneInput,
  input: HTMLInputElement,
): PickerParts {
  const trigger: HTMLButtonElement = requireElement(container, '.phone-field__region', HTMLButtonElement);
  const flag: HTMLElement = requireElement(trigger, '.tlx-flag__image', HTMLElement);
  const callingCode: HTMLElement | null = triggerShowsCallingCode(config)
    ? requireElement(trigger, '.phone-field__calling-code', HTMLElement)
    : null;
  const popup: HTMLElement = requireElement(container, '.phone-field__popup', HTMLElement);
  const search: HTMLInputElement = requireElement(popup, '.phone-field__search', HTMLInputElement);
  const listbox: HTMLElement = requireElement(popup, '.phone-field__listbox', HTMLElement);

  const regions: RegionList = createRegionList(regionListOptions(config));
  const picker: RegionPicker = createRegionPicker({ regions, phone });

  const renderTrigger = (selected: RegionOption | null): void => {
    flag.style.transform = flagTransform(selected === null ? null : selected.region);
    if (callingCode !== null) callingCode.textContent = selected === null ? '' : `+${selected.callingCode}`;
  };

  const attachment: RegionPickerAttachment = attachRegionPicker({
    picker,
    trigger,
    popup,
    search,
    listbox,
    renderOption,
    renderEmpty,
    renderTrigger,
    returnFocusTo: input,
    ...(config.autoFocus ? {} : { autoFocus: false }),
  });
  return { attachment, picker, regions };
}

/** Runs the Web SDK field the way `main.ts` of the Web SDK tab does, on the markup and the stylesheet it shows. */
export function mountWebSdkField(container: HTMLElement, config: PlaygroundConfig): Promise<FieldHandle> {
  const unmount: () => void = mountMarkup(container, webSdkMarkup(config), webSdkStyles(config));
  const input: HTMLInputElement = requireElement(container, '#phone', HTMLInputElement);
  const phone: PhoneInput = createPhoneInput(phoneInputOptions(config, input));
  const pickerParts: PickerParts | null = config.picker ? mountPicker(container, config, phone, input) : null;

  const renderPlaceholder = (state: PhoneInputState): void => {
    input.placeholder = state.placeholder ?? '';
  };
  const unsubscribePlaceholder: () => void = phone.subscribe(renderPlaceholder);
  renderPlaceholder(phone.getState());

  const handle: FieldHandle = {
    subscribe: (listener: () => void): (() => void) => phone.subscribe((): void => listener()),
    readout: () => readPhoneInput(phone),
    ...phoneInputHistory(phone),
    destroy: (): void => {
      unsubscribePlaceholder();
      pickerParts?.attachment.destroy();
      pickerParts?.picker.destroy();
      pickerParts?.regions.destroy();
      phone.destroy();
      unmount();
    },
  };
  return Promise.resolve(handle);
}

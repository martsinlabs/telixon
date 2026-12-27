import type { NumberType } from '@telixon/core';
import { FILTERABLE_NUMBER_TYPES } from '../constants';
import type {
  ChoiceControl,
  NumberTypesControl,
  PanelControl,
  PanelGroup,
  PanelOption,
  PlaygroundConfig,
  SelectControl,
  TextControl,
  ToggleControl,
} from '../models';

/** The rendered panel. `sync` writes a configuration into the controls without firing their change events. */
export interface PanelView {
  sync(config: PlaygroundConfig): void;
}

export interface RenderPanelOptions {
  readonly root: HTMLElement;
  readonly groups: readonly PanelGroup[];
  /** The configuration a change applies to. */
  readonly current: () => PlaygroundConfig;
  readonly onChange: (next: PlaygroundConfig) => void;
}

type Syncer = (config: PlaygroundConfig) => void;

interface Rendered {
  readonly element: HTMLElement;
  readonly sync: Syncer;
  /** The inputs disabled while the control does not apply. */
  readonly inputs: readonly (HTMLInputElement | HTMLSelectElement)[];
}

function labelFor(control: PanelControl, forId: string | null): HTMLElement {
  const label: HTMLElement = document.createElement(forId === null ? 'span' : 'label');
  label.className = 'control-label';
  label.textContent = control.label;
  if (forId !== null && label instanceof HTMLLabelElement) label.htmlFor = forId;
  return label;
}

function renderChoice(control: ChoiceControl, options: RenderPanelOptions): Rendered {
  const element: HTMLDivElement = document.createElement('div');
  element.setAttribute('role', 'radiogroup');
  element.setAttribute('aria-label', control.label);
  element.append(labelFor(control, null));
  const inputs: HTMLInputElement[] = control.options.map((option: PanelOption): HTMLInputElement => {
    const input: HTMLInputElement = document.createElement('input');
    input.type = 'radio';
    input.name = `control-${control.id}`;
    input.value = option.value;
    input.addEventListener('change', (): void => {
      if (input.checked) options.onChange(control.write(options.current(), option.value));
    });
    const label: HTMLLabelElement = document.createElement('label');
    label.className = 'choice';
    label.append(input, ` ${option.label}`);
    element.append(label);
    return input;
  });
  return {
    element,
    inputs,
    sync: (config: PlaygroundConfig): void => {
      const value: string = control.read(config);
      for (const input of inputs) input.checked = input.value === value;
    },
  };
}

/** Whether two option lists offer the same values in the same order. */
function sameOptions(left: readonly PanelOption[], right: readonly PanelOption[]): boolean {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index].value !== right[index].value) return false;
  }
  return true;
}

function renderSelect(control: SelectControl, options: RenderPanelOptions): Rendered {
  const element: HTMLDivElement = document.createElement('div');
  const id = `control-${control.id}`;
  const select: HTMLSelectElement = document.createElement('select');
  select.id = id;
  select.className = 'control-input';
  select.addEventListener('change', (): void => options.onChange(control.write(options.current(), select.value)));
  element.append(labelFor(control, id), select);
  let offered: readonly PanelOption[] = [];
  return {
    element,
    inputs: [select],
    sync: (config: PlaygroundConfig): void => {
      const next: readonly PanelOption[] = control.options(config);
      if (!sameOptions(offered, next)) {
        offered = next;
        select.replaceChildren(
          ...next.map((option: PanelOption): HTMLOptionElement => new Option(option.label, option.value)),
        );
      }
      select.value = control.read(config);
    },
  };
}

function renderToggle(control: ToggleControl, options: RenderPanelOptions): Rendered {
  const input: HTMLInputElement = document.createElement('input');
  input.type = 'checkbox';
  input.id = `control-${control.id}`;
  input.addEventListener('change', (): void => options.onChange(control.write(options.current(), input.checked)));
  const element: HTMLLabelElement = document.createElement('label');
  element.className = 'choice';
  element.append(input, ` ${control.label}`);
  return {
    element,
    inputs: [input],
    sync: (config: PlaygroundConfig): void => {
      input.checked = control.read(config);
    },
  };
}

function renderText(control: TextControl, options: RenderPanelOptions): Rendered {
  const element: HTMLDivElement = document.createElement('div');
  const id = `control-${control.id}`;
  const input: HTMLInputElement = document.createElement('input');
  input.type = 'text';
  input.id = id;
  input.className = control.mono ? 'control-input mono' : 'control-input';
  input.placeholder = control.placeholder;
  input.autocomplete = 'off';
  input.spellcheck = false;
  // The text commits on change, on blur or Enter, never mid-typing of a code.
  input.addEventListener('change', (): void => options.onChange(control.write(options.current(), input.value)));
  element.append(labelFor(control, id), input);
  return {
    element,
    inputs: [input],
    sync: (config: PlaygroundConfig): void => {
      input.value = control.read(config);
    },
  };
}

function renderNumberTypes(control: NumberTypesControl, options: RenderPanelOptions): Rendered {
  const element: HTMLDivElement = document.createElement('div');
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', control.label);
  element.append(labelFor(control, null));
  const grid: HTMLDivElement = document.createElement('div');
  grid.className = 'type-grid';
  const boxes = new Map<NumberType, HTMLInputElement>();
  const commit = (): void => {
    const checked: NumberType[] = FILTERABLE_NUMBER_TYPES.filter((type: NumberType): boolean => {
      const box: HTMLInputElement | undefined = boxes.get(type);
      return box !== undefined && box.checked;
    });
    options.onChange(control.write(options.current(), checked.length === 0 ? null : checked));
  };
  for (const type of FILTERABLE_NUMBER_TYPES) {
    const box: HTMLInputElement = document.createElement('input');
    box.type = 'checkbox';
    box.addEventListener('change', commit);
    const label: HTMLLabelElement = document.createElement('label');
    label.className = 'choice type-choice';
    label.append(box, ` ${type.toLowerCase().replace(/_/g, ' ')}`);
    grid.append(label);
    boxes.set(type, box);
  }
  element.append(grid);
  return {
    element,
    inputs: [...boxes.values()],
    sync: (config: PlaygroundConfig): void => {
      const types: readonly NumberType[] | null = control.read(config);
      for (const [type, box] of boxes) box.checked = types?.includes(type) ?? false;
    },
  };
}

function renderControl(control: PanelControl, options: RenderPanelOptions): Rendered {
  switch (control.kind) {
    case 'choice':
      return renderChoice(control, options);
    case 'select':
      return renderSelect(control, options);
    case 'toggle':
      return renderToggle(control, options);
    case 'text':
      return renderText(control, options);
    case 'number-types':
      return renderNumberTypes(control, options);
  }
}

/** Builds the panel for the groups. Changes go out through `onChange`; `sync` brings a configuration back in. */
export function renderPanel(options: RenderPanelOptions): PanelView {
  const syncers: Syncer[] = [];
  const fragment: DocumentFragment = document.createDocumentFragment();
  for (const group of options.groups) {
    const fieldset: HTMLFieldSetElement = document.createElement('fieldset');
    const legend: HTMLLegendElement = document.createElement('legend');
    legend.textContent = group.legend;
    fieldset.append(legend);
    for (const control of group.controls) {
      const rendered: Rendered = renderControl(control, options);
      const wrapper: HTMLDivElement = document.createElement('div');
      wrapper.className = 'control';
      wrapper.append(rendered.element);
      fieldset.append(wrapper);
      syncers.push(rendered.sync);
      const enabled = control.enabled;
      if (enabled !== undefined) {
        syncers.push((config: PlaygroundConfig): void => {
          const active: boolean = enabled(config);
          wrapper.classList.toggle('inactive', !active);
          for (const input of rendered.inputs) input.disabled = !active;
        });
      }
    }
    fragment.append(fieldset);
  }
  options.root.replaceChildren(fragment);
  return {
    sync: (config: PlaygroundConfig): void => {
      for (const sync of syncers) sync(config);
    },
  };
}

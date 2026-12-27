import type { ChoiceControl, PlaygroundConfig, ToggleControl } from '../../models';

export const formApiControl: ChoiceControl = {
  kind: 'choice',
  id: 'form-api',
  label: 'Form API',
  options: [
    { value: 'reactive', label: 'reactive forms' },
    { value: 'template', label: 'template-driven forms' },
    { value: 'signal', label: 'signal forms' },
  ],
  read: (config: PlaygroundConfig): string => config.formApi,
  write: (config: PlaygroundConfig, value: string): PlaygroundConfig => ({
    ...config,
    formApi: value === 'template' || value === 'signal' ? value : 'reactive',
  }),
};

export const requiredControl: ToggleControl = {
  kind: 'toggle',
  id: 'required',
  label: 'required',
  read: (config: PlaygroundConfig): boolean => config.required,
  write: (config: PlaygroundConfig, checked: boolean): PlaygroundConfig => ({ ...config, required: checked }),
};

export const disabledControl: ToggleControl = {
  kind: 'toggle',
  id: 'disabled',
  label: 'disabled',
  read: (config: PlaygroundConfig): boolean => config.disabled,
  write: (config: PlaygroundConfig, checked: boolean): PlaygroundConfig => ({ ...config, disabled: checked }),
};

export const readonlyControl: ToggleControl = {
  kind: 'toggle',
  id: 'readonly',
  label: 'readonly',
  read: (config: PlaygroundConfig): boolean => config.readonly,
  write: (config: PlaygroundConfig, checked: boolean): PlaygroundConfig => ({ ...config, readonly: checked }),
};

/** The Signal Forms directive is the one Angular field with a read-only input. */
export const signalFormsReadonlyControl: ToggleControl = {
  ...readonlyControl,
  enabled: (config: PlaygroundConfig): boolean => config.formApi === 'signal',
};

export const autoPlaceholderControl: ToggleControl = {
  kind: 'toggle',
  id: 'auto-placeholder',
  label: 'placeholder from the region',
  read: (config: PlaygroundConfig): boolean => config.autoPlaceholder,
  write: (config: PlaygroundConfig, checked: boolean): PlaygroundConfig => ({ ...config, autoPlaceholder: checked }),
};

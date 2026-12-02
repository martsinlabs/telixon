import type { TelixonRegionPickerElement } from '../telixon-region-picker-element';

/** Properties a page may set before the element is defined. The constructor re-applies them through their setters on upgrade. */
export const UPGRADABLE_PROPERTIES: readonly (keyof TelixonRegionPickerElement)[] = Object.freeze([
  'forElement',
  'anchor',
  'popupOffset',
  'renderOption',
  'renderTrigger',
]);

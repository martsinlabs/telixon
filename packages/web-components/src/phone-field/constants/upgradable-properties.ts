import type { TelixonPhoneFieldElement } from '../telixon-phone-field-element';

/** Properties a page may set before the element is defined. The constructor re-applies them through their setters on upgrade. */
export const UPGRADABLE_PROPERTIES: readonly (keyof TelixonPhoneFieldElement)[] = Object.freeze([
  'options',
  'value',
  'errorMessage',
  'name',
  'required',
  'disabled',
  'readOnly',
]);

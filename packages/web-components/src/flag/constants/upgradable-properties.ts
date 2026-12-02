import type { TelixonFlagElement } from '../telixon-flag-element';

/** Properties a page may set before the element is defined. The constructor re-applies them through their setters on upgrade. */
export const UPGRADABLE_PROPERTIES: readonly (keyof TelixonFlagElement)[] = Object.freeze(['region']);

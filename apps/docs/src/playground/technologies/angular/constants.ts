/** The demo application, built from examples/angular/playground into the docs' public folder. */
export const DEMO_TAG = 'telixon-playground-demo';
export const DEMO_SCRIPT_URL = '/demos/angular-playground/main.js';
export const DEMO_STYLES_URL = '/demos/angular-playground/styles.css';
export const DEMO_NOT_BUILT_MESSAGE =
  'The Angular demo is not built. Run pnpm --filter @telixon/docs demos, then reload.';

/** The outputs of the demo component, which Angular Elements dispatches as events of these names. */
export const PHONE_READY_EVENT = 'phoneReady';
export const VALUE_CHANGE_EVENT = 'valueChange';

/** The popup of the Angular region picker, by the class the package's stylesheet contract names. */
export const PICKER_POPUP_SELECTOR = '.tlx-region-picker__popup';

import type {
  InternationalInputControllerConfig,
  NationalInputControllerConfig,
  NumberType,
  PhoneNumber,
  RegionCode,
  ValidationError,
} from '@telixon/core';

type PhoneInputBaseOptions = {
  input: PhoneInputElement;
  initialValue?: string;
  regionFilter?: readonly RegionCode[] | null;
  numberTypeFilter?: readonly NumberType[] | null;
  placeholderNumberType?: NumberType;
};

/**
 * The DOM element that PhoneInput attaches to. Must be an `<input type="text">` or `<input type="tel">`.
 */
export type PhoneInputElement = HTMLInputElement;

/**
 * Snapshot of the input controller produced after every state change.
 *
 * - `value`: formatted phone string currently in the input.
 * - `region`: ISO region code resolved from the digits, or `null` when unresolved.
 * - `pendingCallingCode`: the calling code the field needs and the application has not installed, as digits without the `+`, or `null`. While it is set the value holds the digits as typed and `validationError` is `null`. The state is emitted again once the code is installed.
 * - `selectionStart` / `selectionEnd`: caret range within `value` after the last operation.
 * - `regionFilter` / `numberTypeFilter`: active filter values (`null` = no restriction).
 * - `placeholder`: example for resolved region + display config, or `null` when unresolved.
 * - `validationError`: structured outcome from `PhoneNumber.getValidationError()`, or `null` when none apply.
 */
export type PhoneInputState = {
  readonly value: string;
  readonly region: RegionCode | null;
  readonly pendingCallingCode: string | null;
  readonly selectionStart: number;
  readonly selectionEnd: number;
  readonly regionFilter: readonly RegionCode[] | null;
  readonly numberTypeFilter: readonly NumberType[] | null;
  readonly placeholder: string | null;
  readonly validationError: ValidationError | null;
};

/**
 * Options for a national PhoneInput. `defaultRegion` selects the territory whose national formatting applies.
 */
export type NationalPhoneInputOptions = { mode: 'national' } & PhoneInputBaseOptions & NationalInputControllerConfig;

/**
 * Options for an international PhoneInput. By default the calling code is part of the input value;
 * set `display.callingCodeInInput: false` (with a `defaultRegion`) to keep it outside the input.
 */
export type InternationalPhoneInputOptions = {
  mode: 'international';
} & PhoneInputBaseOptions &
  InternationalInputControllerConfig;

/**
 * Discriminated union of PhoneInput options keyed by `mode`.
 */
export type PhoneInputOptions = NationalPhoneInputOptions | InternationalPhoneInputOptions;

/**
 * Subscriber callback. Receives the latest state on every emit.
 */
export type PhoneInputListener = (state: PhoneInputState) => void;

/**
 * Headless phone input controller bound to a DOM `<input>`.
 *
 * Subscribe to receive state changes; call mutators to drive the controller. The initial state is
 * applied to the DOM at construction but not emitted to subscribers. Call `getState()` after
 * `subscribe` to read the bootstrap value. Call `destroy` to detach all listeners.
 */
export type PhoneInput = {
  /** Subscribe to state changes. Returns an unsubscribe function. */
  subscribe(listener: PhoneInputListener): () => void;
  /** Replace the current value with the given digits as a single parse-and-format operation. Pushes a new history entry. */
  setValue(value: string): void;
  /** Switch the active region and re-resolve the current digits under its rules. Pushes a new history entry. */
  setRegion(region: RegionCode): void;
  /** Read the current state without subscribing. */
  getState(): PhoneInputState;
  /** True when an undo step is available. */
  canUndo(): boolean;
  /** True when a redo step is available. */
  canRedo(): boolean;
  /** Revert to the previous history entry. No-op when `canUndo()` is false. */
  undo(): void;
  /** Restore the next history entry. No-op when `canRedo()` is false. */
  redo(): void;
  /** Clear undo/redo history, keeping only the current entry. */
  clearHistory(): void;
  /** Build a {@link PhoneNumber} from the current digits and resolution. Throws `CallingCodeNotInstalledError` while `pendingCallingCode` is set. */
  getPhoneNumber(): PhoneNumber;
  /** Restrict resolution to the given regions. `null` removes the restriction. No-op when the value is unchanged. */
  setRegionFilter(regions: readonly RegionCode[] | null): void;
  /** Restrict resolution to the given number types. `null` removes the restriction. No-op when the value is unchanged. */
  setNumberTypeFilter(numberTypes: readonly NumberType[] | null): void;
  /** Detach all DOM listeners and clear subscribers. Idempotent. */
  destroy(): void;
};

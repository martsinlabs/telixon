import { RegionCode } from '@telixon/engine';
import { InputControllerState } from '../../models';

/** National controller state; carries the typed digit stream as the source of truth behind the rendered value. */
export interface NationalControllerState extends InputControllerState {
  /** The digits the user actually typed; the rendered value shows them in order and never feeds back. */
  readonly rawDigits: string;
  /** Caret position inside `rawDigits`. */
  readonly rawCaretIndex: number;
}

/** Config for {@link createNationalInputController}. `defaultRegion` is required: the field holds one region's national number. */
export interface NationalInputControllerConfig {
  /** The region the field formats for. */
  defaultRegion: RegionCode;
  /** Restricts validity to `defaultRegion`, as in {@link ParsePhoneNumberOptions}. */
  strict?: boolean;
  /** Seeds the field with a starting value. */
  initialValue?: string;
  /** Bounds the undo and redo history. */
  maxHistorySize?: number;
}

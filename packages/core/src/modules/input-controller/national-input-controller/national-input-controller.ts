import { getRegistry } from '@telixon/core/registry';
import { DIGIT_CHARS } from '@telixon/core/utils/digit-value';
import { requireCallingCode } from '@telixon/core/utils/require-calling-code';
import { toInputString } from '@telixon/core/utils/to-input-string';
import {
  findRegionIndex,
  getRegionCallingCodeIndex,
  getRegionNationalPrefixRules,
  NationalPrefixRules,
  normalizeNationalNumber,
  NumberType,
  RegionCode,
} from '@telixon/engine';
import { NumberResolver } from '../../number-resolver';
import { NumberResolverSnapshot, NumberTypeProfileRef } from '../../number-resolver/models';
import { ResolvedNumberState, resolveNumber } from '../../number-resolver/resolve-number';
import { resolveProfile } from '../../number-resolver/resolve-profile';
import { createNumberTypeFilter, createRegionFilter } from '../../number-resolver/utils/filter-factory';
import { stripIddPrefix } from '../../number-resolver/utils/strip-idd-prefix';
import { createPhoneNumber, PhoneNumber, toResolvedPhoneNumber } from '../../phone-number';
import { InputStateHistory } from '../input-state-history';
import { InputChange, InputController, InputState } from '../models';
import {
  collectDigits,
  findNextDigitPosition,
  findPreviousDigitPosition,
  toInputState,
  toInputStateWithSelection,
} from '../utils';
import { InternationalPasteRead, readInternationalPaste } from '../utils/read-international-paste';
import { resolveInput } from '../utils/resolve-input';
import { NationalControllerState, NationalInputControllerConfig } from './models';
import { resolveNationalControllerState, resolvePendingNationalControllerState } from './utils';
import { typedRangeForSelection } from './utils/digit-alignment';

function hasTypedNationalPrefix(rawDigits: string, prefixRules: NationalPrefixRules | undefined): boolean {
  if (!prefixRules?.nationalPrefix) {
    return false;
  }

  return rawDigits.startsWith(prefixRules.nationalPrefix);
}

class NationalInputController implements InputController {
  #history!: InputStateHistory<NationalControllerState>;

  #numberResolver: NumberResolver = new NumberResolver();

  #defaultRegionIndex: number = -1;

  #defaultCallingCodeIndex: number = -1;

  readonly #config: NationalInputControllerConfig;

  constructor(config: NationalInputControllerConfig) {
    this.#config = config;
    this.#setRegion(this.#config.defaultRegion);

    if (this.#config.strict) {
      this.#numberResolver.setStrict(true);
    }

    const initialDigits: string = collectDigits(config.initialValue ?? '');
    this.#history = new InputStateHistory(
      this.#resolveFromTyped(initialDigits, initialDigits.length),
      config.maxHistorySize,
    );
  }

  #setRegion(region: RegionCode): void {
    this.#defaultRegionIndex = findRegionIndex(getRegistry().metadata, region);

    this.#defaultCallingCodeIndex =
      this.#defaultRegionIndex !== -1
        ? getRegionCallingCodeIndex(getRegistry().metadata, this.#defaultRegionIndex)
        : -1;
  }

  #seedResolver(): void {
    if (this.#defaultCallingCodeIndex !== -1) {
      this.#numberResolver.setCallingCodeIndex(this.#defaultCallingCodeIndex);
    } else {
      this.#numberResolver.reset();
    }
  }

  // Resolves the state from the typed digits. The rendered value is derived output and is never parsed back.
  #resolveFromTyped(
    typedDigits: string,
    typedCaretIndex: number,
    direction: 'forward' | 'backward' = 'forward',
  ): NationalControllerState {
    const numberResolver: NumberResolver = this.#numberResolver;

    this.#seedResolver();

    // The field's region is not installed: nothing of it can be read, and the digits stay as typed until it is.
    if (numberResolver.pendingCallingCodeIndex !== -1) {
      return resolvePendingNationalControllerState(
        numberResolver.snapshot,
        this.#defaultRegionIndex,
        numberResolver.pendingCallingCodeIndex,
        typedDigits,
        typedCaretIndex,
        null,
      );
    }

    // Digits dialed through the region's IDD prefix are a number of another calling code, which getPhoneNumber reads. While that code is not installed the field waits for it, the way the query would throw for it.
    if (this.#defaultRegionIndex !== -1 && this.#dialsPendingCallingCode(typedDigits)) {
      return resolvePendingNationalControllerState(
        numberResolver.snapshot,
        this.#defaultRegionIndex,
        numberResolver.pendingCallingCodeIndex,
        typedDigits,
        typedCaretIndex,
        null,
      );
    }

    const prefixRules: NationalPrefixRules | undefined =
      this.#defaultRegionIndex === -1
        ? undefined
        : getRegionNationalPrefixRules(getRegistry().metadata, this.#defaultRegionIndex);

    // normalizedDigits drive validation; displayDigits drive formatting (no untyped digit shown).
    let normalizedDigits: string = typedDigits;
    let displayDigits: string = typedDigits;
    if (typedDigits.length > 0 && prefixRules) {
      const normalized = normalizeNationalNumber(typedDigits, prefixRules);
      normalizedDigits = normalized.normalizedDigits;
      displayDigits = normalized.displayDigits;
    }

    const nationalPrefixTyped: boolean = hasTypedNationalPrefix(typedDigits, prefixRules);

    for (let i = 0; i < normalizedDigits.length; i++) {
      numberResolver.advance(normalizedDigits.charCodeAt(i) - 48);
    }

    const snapshot: NumberResolverSnapshot = numberResolver.snapshot;
    const profile: NumberTypeProfileRef | null = resolveProfile(snapshot, this.#defaultRegionIndex);

    return resolveNationalControllerState(
      snapshot,
      profile,
      this.#defaultRegionIndex,
      nationalPrefixTyped,
      typedDigits,
      displayDigits,
      typedCaretIndex,
      prefixRules,
      direction,
    );
  }

  // True when the typed digits begin with the region's IDD prefix and the remainder completes a calling code that is not installed. The remainder walks the prefix on the controller's resolver, reseeded for the national read when the answer is false.
  #dialsPendingCallingCode(typedDigits: string): boolean {
    const iddRemainder: string | null = stripIddPrefix(typedDigits, getRegistry().metadata, this.#defaultRegionIndex);
    if (iddRemainder === null) return false;

    const numberResolver: NumberResolver = this.#numberResolver;
    numberResolver.reset();
    for (let i = 0; i < iddRemainder.length; i++) {
      numberResolver.advance(iddRemainder.charCodeAt(i) - 48);
    }
    if (numberResolver.pendingCallingCodeIndex !== -1) return true;

    this.#seedResolver();
    return false;
  }

  // An edit on our own rendering maps onto the stored typed digits. A foreign value (autofill) is parsed from scratch.
  #resolveFromEdit(
    value: string,
    change: InputChange,
    direction: 'forward' | 'backward' = 'forward',
    isDelete: boolean = false,
  ): NationalControllerState {
    let nextState: NationalControllerState;

    const current: NationalControllerState = this.#history.current;
    if (value === current.value) {
      const insertedDigits: string = collectDigits(change.insertText);
      const range = typedRangeForSelection(
        current.alignment,
        current.rawDigits.length,
        value,
        change.selectionStart,
        change.selectionEnd,
      );
      const typedDigits: string =
        current.rawDigits.slice(0, range.start) + insertedDigits + current.rawDigits.slice(range.end);
      nextState = this.#resolveFromTyped(typedDigits, range.start + insertedDigits.length, direction);
    } else {
      let digits = '';
      const caretIndex: number = resolveInput(value, change, {
        advance(digit: number): void {
          digits += DIGIT_CHARS[digit];
        },
      });
      nextState = this.#resolveFromTyped(digits, caretIndex, direction);
    }

    // When a delete leaves the field empty, drop the hidden typed digits too.
    if (isDelete && nextState.value === '' && nextState.rawDigits !== '') {
      return this.#resolveFromTyped('', 0, direction);
    }
    return nextState;
  }

  // A pasted international number under the field's own calling code enters in the national format, as if typed. One under another calling code is left to the typed read, installed or not.
  #resolveInternationalText(text: string): NationalControllerState | null {
    const read: InternationalPasteRead | null = readInternationalPaste(
      text,
      this.#defaultRegionIndex,
      this.#numberResolver.regionFilter,
      this.#numberResolver.numberTypeFilter,
    );
    if (read === null) return null;

    if (read.pending) {
      if (read.callingCodeIndex !== this.#defaultCallingCodeIndex) return null;
      // The field's own calling code is not installed: the digits after the code stand in as typed, and the text stays with the state to read again once the code arrives.
      this.#seedResolver();
      return resolvePendingNationalControllerState(
        this.#numberResolver.snapshot,
        this.#defaultRegionIndex,
        read.callingCodeIndex,
        read.nationalDigits,
        read.nationalDigits.length,
        text,
      );
    }
    if (read.snapshot.callingCodeIndex !== this.#defaultCallingCodeIndex) return null;

    const phoneNumber: PhoneNumber = createPhoneNumber(
      toResolvedPhoneNumber(read.resolved, this.#defaultRegionIndex, null),
    );
    const digits: string = collectDigits(phoneNumber.formatNational() ?? read.snapshot.nationalDigits);
    return this.#resolveFromTyped(digits, digits.length);
  }

  // The whole-text read setValue performs: a pasted international number, else the digits as typed.
  #resolveWholeText(value: string): NationalControllerState {
    const typedDigits: string = collectDigits(value);
    return this.#resolveInternationalText(value) ?? this.#resolveFromTyped(typedDigits, typedDigits.length);
  }

  insert(value: string, text: string, selectionStart: number, selectionEnd: number): InputState {
    const safeValue: string = toInputString(value);
    const safeText: string = toInputString(text);
    this.#history.updateCurrentSelection(selectionStart, selectionEnd);
    // A state left pending resolves once its selection is recorded on the digits it showed, which keeps the heal out of the edit's history entry.
    this.#resolvePending();

    this.#history.push(
      (safeText.length > 1 ? this.#resolveInternationalText(safeText) : null) ??
        this.#resolveFromEdit(safeValue, { insertText: safeText, selectionStart, selectionEnd }, 'forward'),
    );

    return toInputState(this.#history.current);
  }

  deleteBackward(rawValue: string, selectionStart: number, selectionEnd: number): InputState {
    const value: string = toInputString(rawValue);
    this.#history.updateCurrentSelection(selectionStart, selectionEnd);
    this.#resolvePending();
    if (selectionStart === 0 && selectionEnd === 0) {
      return toInputStateWithSelection(this.#history.current, 0, 0);
    }

    let effectiveStart: number = selectionStart;
    let effectiveEnd: number = selectionEnd;

    if (selectionStart === selectionEnd) {
      const position: number = findPreviousDigitPosition(value, selectionStart);

      if (position === -1) return toInputState(this.#history.current);

      effectiveStart = position;
      effectiveEnd = position + 1;
    }

    this.#history.push(
      this.#resolveFromEdit(
        value,
        { insertText: '', selectionStart: effectiveStart, selectionEnd: effectiveEnd },
        'backward',
        true,
      ),
    );

    return toInputState(this.#history.current);
  }

  deleteForward(rawValue: string, selectionStart: number, selectionEnd: number): InputState {
    const value: string = toInputString(rawValue);
    this.#history.updateCurrentSelection(selectionStart, selectionEnd);
    this.#resolvePending();

    let effectiveStart: number = selectionStart;
    let effectiveEnd: number = selectionEnd;

    if (selectionStart === selectionEnd) {
      const position: number = findNextDigitPosition(value, selectionStart);
      if (position === -1) return toInputState(this.#history.current);
      effectiveStart = position;
      effectiveEnd = position + 1;
    }

    this.#history.push(
      this.#resolveFromEdit(
        value,
        { insertText: '', selectionStart: effectiveStart, selectionEnd: effectiveEnd },
        'forward',
        true,
      ),
    );

    return toInputState(this.#history.current);
  }

  setValue(rawValue: string): InputState {
    // A state left pending resolves first. Re-setting its raw digits after the install then renders them.
    this.#resolvePending();
    const value: string = toInputString(rawValue);
    // Re-setting the exact current value leaves the rendering untouched and only moves the caret to the end.
    if (value === this.#history.current.value) {
      const end: number = value.length;
      this.#history.updateCurrentSelection(end, end);
      return toInputStateWithSelection(this.#history.current, end, end);
    }

    this.#history.push(this.#resolveWholeText(value));

    return toInputState(this.#history.current);
  }

  setRegion(region: RegionCode): InputState {
    // A region the engine does not know names nothing to switch to. The field keeps the one it has.
    if (findRegionIndex(getRegistry().metadata, region) === -1) return toInputState(this.#history.current);

    this.#resolvePending();
    this.#setRegion(region);

    const { rawDigits } = this.#history.current;

    this.#history.push(this.#resolveFromTyped(rawDigits, rawDigits.length));

    return toInputState(this.#history.current);
  }

  setRegionFilter(regions: readonly RegionCode[] | null): InputState {
    this.#numberResolver.setRegionFilter(regions ? createRegionFilter(regions) : null);
    return this.#recomputeState();
  }

  setNumberTypeFilter(numberTypes: readonly NumberType[] | null): InputState {
    this.#numberResolver.setNumberTypeFilter(numberTypes ? createNumberTypeFilter(numberTypes) : null);
    return this.#recomputeState();
  }

  #recomputeState(): InputState {
    this.#resolvePending();
    const current: NationalControllerState = this.#history.current;
    // A pasted number still waiting for its calling code reads under the filters once it arrives.
    if (current.pendingText !== null) return toInputState(current);

    // Re-renders the stored typed digits under the new filters.
    const nextState: NationalControllerState = this.#resolveFromTyped(current.rawDigits, current.rawCaretIndex);
    // When the value did not change, keep the selection where it was.
    const renderedState: NationalControllerState =
      nextState.value === current.value
        ? { ...nextState, selectionStart: current.selectionStart, selectionEnd: current.selectionEnd }
        : nextState;
    this.#history.replaceCurrent(renderedState);
    return toInputState(this.#history.current);
  }

  clearHistory(): void {
    this.#history.clearHistory();
  }

  getPhoneNumber(): PhoneNumber {
    this.#resolvePending();
    // A field still waiting for a calling code has no number to query. The error names the code, as a query of it does.
    const { pendingCallingCode, snapshot } = this.#history.current;
    if (pendingCallingCode !== null) requireCallingCode(snapshot.pendingCallingCodeIndex);

    // Queries resolve the displayed value, which keeps getPhoneNumber in agreement with parsePhoneNumber of what the field shows.
    const resolved: ResolvedNumberState = resolveNumber({
      input: this.#history.current.value,
      hasLeadingPlus: false,
      seedCallingCodeIndex: -1,
      defaultRegionIndex: this.#defaultRegionIndex,
      regionFilter: this.#numberResolver.regionFilter,
      numberTypeFilter: this.#numberResolver.numberTypeFilter,
      strict: this.#config.strict === true,
    });

    return createPhoneNumber(toResolvedPhoneNumber(resolved, this.#defaultRegionIndex, null));
  }

  undo(): InputState {
    this.#history.undo();
    // A snapshot taken while its region was pending resolves once the region is installed.
    this.#resolvePending();
    return toInputState(this.#history.current);
  }

  redo(): InputState {
    this.#history.redo();
    this.#resolvePending();
    return toInputState(this.#history.current);
  }

  get canUndo(): boolean {
    return this.#history.canUndo;
  }

  get canRedo(): boolean {
    return this.#history.canRedo;
  }

  // A state left pending resolves on the next read once its calling code is installed, which lets an adapter wait on whenCallingCodeInstalled and read again.
  #resolvePending(): void {
    const current: NationalControllerState = this.#history.current;
    if (current.pendingCallingCode === null || current.snapshot.pendingCallingCodeIndex === -1) return;
    if (!getRegistry().isCallingCodeInstalled(current.snapshot.pendingCallingCodeIndex)) return;
    // A pasted number held as typed reads again as the paste it was; a state from an edit renders its typed digits.
    this.#history.replaceCurrent(
      current.pendingText !== null
        ? this.#resolveWholeText(current.pendingText)
        : this.#resolveFromTyped(current.rawDigits, current.rawCaretIndex),
    );
  }

  get currentState(): InputState {
    this.#resolvePending();
    return toInputState(this.#history.current);
  }
}

/**
 * Creates an {@link InputController} for one region's national format. The calling code
 * never appears in the field.
 *
 * @example
 * const controller = createNationalInputController({ defaultRegion: 'US' });
 * controller.insert('(415) 555-013', '2', 13, 13);
 * // { value: '(415) 555-0132', region: 'US', selectionStart: 14, selectionEnd: 14 }
 */
export function createNationalInputController(config: NationalInputControllerConfig): InputController {
  return new NationalInputController(config);
}

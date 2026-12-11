import { BinaryFilter } from '@telixon/core/models';
import { getRegistry } from '@telixon/core/registry';
import { isDigitCharCode } from '@telixon/core/utils/digit-value';
import { requireCallingCode } from '@telixon/core/utils/require-calling-code';
import { toInputString } from '@telixon/core/utils/to-input-string';
import {
  findRegionIndex,
  getCallingCodeDigits,
  getRegionCallingCodeIndex,
  NumberType,
  RegionCode,
} from '@telixon/engine';
import { NumberResolver } from '../../number-resolver';
import { NumberResolverSnapshot, NumberTypeProfileRef } from '../../number-resolver/models';
import { ResolvedNumberState, resolveNumber } from '../../number-resolver/resolve-number';
import { resolveProfile } from '../../number-resolver/resolve-profile';
import { createNumberTypeFilter, createRegionFilter } from '../../number-resolver/utils/filter-factory';
import { resolvePrimaryRegionIndex } from '../../number-resolver/utils/resolve-primary-region-index';
import { stateMatchesFilters } from '../../number-resolver/utils/state-matches-filters';
import { createPhoneNumber, PhoneNumber, toResolvedPhoneNumber } from '../../phone-number';
import { InputStateHistory } from '../input-state-history';
import { InputChange, InputController, InputControllerState, InputState } from '../models';

import {
  collectDigits,
  findNextDigitPosition,
  findPreviousDigitPosition,
  toInputState,
  toInputStateWithSelection,
} from '../utils';
import {
  InternationalPasteRead,
  PendingInternationalPaste,
  readInternationalPaste,
} from '../utils/read-international-paste';
import { resolveInput } from '../utils/resolve-input';
import { InternationalInputControllerConfig } from './models';
import { resolveInternationalControllerState } from './utils';

function hasDigitAtOrAfter(value: string, index: number): boolean {
  for (let i = index; i < value.length; i++) {
    if (isDigitCharCode(value.charCodeAt(i))) return true;
  }
  return false;
}

class InternationalInputController implements InputController {
  #history!: InputStateHistory<InputControllerState>;

  #numberResolver: NumberResolver = new NumberResolver();

  #defaultRegionIndex: number = -1;

  #defaultCallingCodeIndex: number = -1;

  #defaultCallingCode: string | null = null;

  #plusErasable: boolean = false;

  readonly #config: InternationalInputControllerConfig;

  constructor(config: InternationalInputControllerConfig = {}) {
    this.#config = config;
    if (this.#config.defaultRegion) {
      this.#setDefaultRegion(this.#config.defaultRegion);
    }

    if (this.#config.strict) {
      this.#numberResolver.setStrict(true);
    }

    const display = this.#config.display;
    this.#plusErasable = display !== undefined && display.callingCodeInInput && display.plusPrefix === 'erasable';

    const shouldShowCallingCode: boolean = this.#config.display?.callingCodeInInput !== false;
    const insertText: string = config.initialValue ?? (shouldShowCallingCode ? (this.#defaultCallingCode ?? '') : '');

    // Only an explicit '+' or the calling-code seed primes the plus; every plus-less start, the
    // empty string included, begins with the plus erased so an empty field renders truly empty.
    const seededPrimer: boolean = config.initialValue === undefined && insertText !== '';
    const initialPlusErased: boolean = this.#plusErasable && !insertText.startsWith('+') && !seededPrimer;

    this.#history = new InputStateHistory(
      this.#resolveState(
        '',
        {
          insertText,
          selectionStart: 0,
          selectionEnd: 0,
        },
        'forward',
        initialPlusErased,
      ),
      config.maxHistorySize,
    );
  }

  #setDefaultRegion(region: RegionCode): void {
    const registry = getRegistry();
    this.#defaultRegionIndex = findRegionIndex(registry.metadata, region);

    this.#defaultCallingCodeIndex =
      this.#defaultRegionIndex !== -1 ? getRegionCallingCodeIndex(registry.metadata, this.#defaultRegionIndex) : -1;
    this.#defaultCallingCode =
      this.#defaultCallingCodeIndex !== -1
        ? getCallingCodeDigits(registry.metadata, this.#defaultCallingCodeIndex)
        : null;
  }

  // With the calling code outside the field, the digits walk behind the named code; with it inside, they spell the code themselves.
  #seedResolver(callingCodeIndex: number): void {
    if (this.#config.display?.callingCodeInInput === false && callingCodeIndex !== -1) {
      this.#numberResolver.setCallingCodeIndex(callingCodeIndex);
    } else {
      this.#numberResolver.reset();
    }
  }

  // The calling code the digits in the field belong to: the one a pending state waits for, which a paste can bring in, else the default region's.
  get #heldCallingCodeIndex(): number {
    const pendingCallingCodeIndex: number = this.#history.current.snapshot.pendingCallingCodeIndex;
    return pendingCallingCodeIndex !== -1 ? pendingCallingCodeIndex : this.#defaultCallingCodeIndex;
  }

  // Resolves the value after the change behind `callingCodeIndex`, the default region's code unless the caller names the one the digits already belong to.
  #resolveState(
    value: string,
    change: InputChange,
    direction: 'forward' | 'backward' = 'forward',
    plusErased: boolean = false,
    callingCodeIndex: number = this.#defaultCallingCodeIndex,
  ): InputControllerState {
    const numberResolver: NumberResolver = this.#numberResolver;

    this.#seedResolver(callingCodeIndex);

    const caretIndex: number = resolveInput(value, change, numberResolver);

    const snapshot: NumberResolverSnapshot = numberResolver.snapshot;
    const profile: NumberTypeProfileRef | null = resolveProfile(snapshot, this.#defaultRegionIndex);

    return resolveInternationalControllerState(
      snapshot,
      caretIndex,
      profile,
      this.#config.display,
      direction,
      plusErased,
      this.#defaultRegionIndex,
    );
  }

  get #plusErased(): boolean {
    return this.#history.current.plusErased;
  }

  // True when the deleted range covers the leading plus of the current value.
  #erasesPlus(value: string, selectionStart: number, selectionEnd: number): boolean {
    return this.#plusErasable && selectionStart === 0 && selectionEnd > 0 && value.startsWith('+');
  }

  // A pasted number often repeats the calling code the field already shows. When the raw read dies
  // on the doubled code, the insert retries with the duplicate stripped and keeps the resolvable read.
  #dedupedCallingCodeInsert(
    value: string,
    insertText: string,
    selectionStart: number,
    selectionEnd: number,
    plusErased: boolean,
  ): InputControllerState | null {
    const snapshot: NumberResolverSnapshot = this.#history.current.snapshot;
    const callingCode: string = snapshot.callingCodeDigits;
    if (callingCode === '' || !snapshot.callingCodeCompleted || snapshot.nationalDigits !== '') return null;

    const insertedDigits: string = collectDigits(insertText);
    if (insertedDigits.length < callingCode.length + 4) return null;
    if (!insertedDigits.startsWith(callingCode)) return null;
    if (hasDigitAtOrAfter(value, selectionStart)) return null;

    return this.#resolveState(
      value,
      {
        insertText: insertedDigits.slice(callingCode.length),
        selectionStart,
        selectionEnd,
      },
      'forward',
      plusErased,
    );
  }

  // A pasted international number replaces the field. With the calling code outside the field, the
  // number's region becomes the field's region and its national part the field's text.
  #resolveInternationalText(text: string): InputControllerState | null {
    const read: InternationalPasteRead | null = readInternationalPaste(
      text,
      this.#defaultRegionIndex,
      this.#numberResolver.regionFilter,
      this.#numberResolver.numberTypeFilter,
    );
    if (read === null) return null;
    if (read.pending) return this.#resolvePendingPaste(text, read);

    if (this.#config.display?.callingCodeInInput !== false) {
      return this.#resolveState('', { insertText: read.text, selectionStart: 0, selectionEnd: 0 }, 'forward', false);
    }

    const { snapshot } = read;

    // A complete number names its region. An incomplete one keeps the field's region under the same calling code. A number under a non-geographical calling code names none. The selector has no entry for it.
    const profile: NumberTypeProfileRef | null = resolveProfile(snapshot, this.#defaultRegionIndex);
    const keepsRegion: boolean = profile === null && snapshot.callingCodeDigits === this.#defaultCallingCode;
    const regionIndex: number =
      profile !== null
        ? profile.regionIndex
        : keepsRegion
          ? this.#defaultRegionIndex
          : resolvePrimaryRegionIndex(snapshot.callingCodeState, this.#defaultRegionIndex);
    const region: RegionCode | null = getRegistry().regionIds[regionIndex] ?? null;
    if (region === null) return null;
    // A region the filter rejects stays out, and a strict field keeps the region it is pinned to.
    // The paste then reads literally, as any other text does.
    const regionFilter: BinaryFilter | null = this.#numberResolver.regionFilter;
    if (regionFilter !== null && regionFilter[regionIndex] === 0) return null;
    if (this.#config.strict === true && regionIndex !== this.#defaultRegionIndex) return null;

    this.#setDefaultRegion(region);
    return this.#resolveState(
      '',
      { insertText: snapshot.nationalDigits, selectionStart: 0, selectionEnd: 0 },
      'forward',
      false,
    );
  }

  // A pasted number whose calling code is not installed: the digits after the code show under it, the code's region is named as pending, and the text stays with the state to read again once the code arrives. A strict field pinned to another calling code, and a region filter admitting nothing under the code, never take the number, which leaves the text to the literal read.
  #resolvePendingPaste(text: string, read: PendingInternationalPaste): InputControllerState | null {
    if (this.#config.strict === true && read.callingCodeIndex !== this.#defaultCallingCodeIndex) return null;

    const numberResolver: NumberResolver = this.#numberResolver;
    numberResolver.setCallingCodeIndex(read.callingCodeIndex);
    for (let i = 0; i < read.nationalDigits.length; i++) {
      numberResolver.advance(read.nationalDigits.charCodeAt(i) - 48);
    }
    const snapshot: NumberResolverSnapshot = numberResolver.snapshot;
    const regionFilter: BinaryFilter | null = numberResolver.regionFilter;
    if (regionFilter !== null && !stateMatchesFilters(null, snapshot.callingCodeState, regionFilter, null)) return null;

    const callingCodeShown: boolean = this.#config.display?.callingCodeInInput !== false;
    // The selector has no entry for a non-geographical calling code. Its number reads literally, as the refused cases above do.
    if (
      !callingCodeShown &&
      getRegistry().regionIds[resolvePrimaryRegionIndex(snapshot.callingCodeState, -1)] === null
    ) {
      return null;
    }
    const caretIndex: number = (callingCodeShown ? snapshot.callingCodeDigits.length : 0) + read.nationalDigits.length;
    const state: InputControllerState = resolveInternationalControllerState(
      snapshot,
      caretIndex,
      null,
      this.#config.display,
      'forward',
      false,
      this.#defaultRegionIndex,
    );
    return { ...state, pendingText: text };
  }

  // The whole-text read setValue performs: a pasted international number, else the text as typed. With an erasable plus, the text decides plus visibility.
  #resolveWholeText(value: string): InputControllerState {
    const plusErased: boolean = this.#plusErasable && !value.startsWith('+');
    return (
      this.#resolveInternationalText(value) ??
      this.#resolveState('', { insertText: value, selectionStart: 0, selectionEnd: 0 }, 'forward', plusErased)
    );
  }

  insert(rawValue: string, rawText: string, selectionStart: number, selectionEnd: number): InputState {
    const value: string = toInputString(rawValue);
    const text: string = toInputString(rawText);
    this.#history.updateCurrentSelection(selectionStart, selectionEnd);
    // A state left pending resolves once its selection is recorded on the digits it showed, which keeps the heal out of the edit's history entry.
    this.#resolvePending();

    // One character is never a whole number, which keeps a keystroke out of the paste read.
    const pasted: InputControllerState | null = text.length > 1 ? this.#resolveInternationalText(text) : null;
    if (pasted !== null) {
      this.#history.push(pasted);
      return toInputState(this.#history.current);
    }

    const plusRestored: boolean = selectionStart === 0 && text.startsWith('+');
    const plusErased: boolean = this.#plusErased && !plusRestored;

    let nextState: InputControllerState = this.#resolveState(
      value,
      {
        insertText: text,
        selectionStart,
        selectionEnd,
      },
      'forward',
      plusErased,
      this.#heldCallingCodeIndex,
    );

    if (nextState.profileRef === null && text.length >= 5) {
      const dedupedState: InputControllerState | null = this.#dedupedCallingCodeInsert(
        value,
        text,
        selectionStart,
        selectionEnd,
        plusErased,
      );
      if (dedupedState !== null && dedupedState.profileRef !== null) nextState = dedupedState;
    }

    this.#history.push(nextState);

    return toInputState(this.#history.current);
  }

  deleteBackward(rawValue: string, selectionStart: number, selectionEnd: number): InputState {
    const value: string = toInputString(rawValue);
    this.#history.updateCurrentSelection(selectionStart, selectionEnd);
    this.#resolvePending();
    if (selectionStart === 0 && selectionEnd === 0) {
      return toInputStateWithSelection(this.#history.current, 0, 0);
    }

    // Backspace with the caret right after a visible erasable plus erases the plus and keeps the digits.
    if (this.#plusErasable && selectionStart === 1 && selectionEnd === 1 && value.startsWith('+')) {
      this.#history.push(
        this.#resolveState(
          value,
          { insertText: '', selectionStart: 1, selectionEnd: 1 },
          'backward',
          true,
          this.#heldCallingCodeIndex,
        ),
      );
      return toInputState(this.#history.current);
    }

    let effectiveStart: number = selectionStart;
    let effectiveEnd: number = selectionEnd;

    if (selectionStart === selectionEnd) {
      const position: number = findPreviousDigitPosition(value, selectionStart);

      if (position === -1) return toInputState(this.#history.current);

      effectiveStart = position;
      effectiveEnd = position + 1;
    }

    const nextState: InputControllerState = this.#resolveState(
      value,
      {
        insertText: '',
        selectionStart: effectiveStart,
        selectionEnd: effectiveEnd,
      },
      'backward',
      this.#plusErased || this.#erasesPlus(value, selectionStart, selectionEnd),
      this.#heldCallingCodeIndex,
    );

    this.#history.push(nextState);

    return toInputState(this.#history.current);
  }

  deleteForward(rawValue: string, selectionStart: number, selectionEnd: number): InputState {
    const value: string = toInputString(rawValue);
    this.#history.updateCurrentSelection(selectionStart, selectionEnd);
    this.#resolvePending();
    // Forward delete with the caret on a visible erasable plus erases the plus and keeps the digits.
    if (this.#plusErasable && selectionStart === 0 && selectionEnd === 0 && value.startsWith('+')) {
      this.#history.push(
        this.#resolveState(
          value,
          { insertText: '', selectionStart: 0, selectionEnd: 0 },
          'forward',
          true,
          this.#heldCallingCodeIndex,
        ),
      );
      return toInputState(this.#history.current);
    }

    let effectiveStart: number = selectionStart;
    let effectiveEnd: number = selectionEnd;

    if (selectionStart === selectionEnd) {
      const position: number = findNextDigitPosition(value, selectionStart);
      if (position === -1) return toInputState(this.#history.current);
      effectiveStart = position;
      effectiveEnd = position + 1;
    }

    const nextState: InputControllerState = this.#resolveState(
      value,
      {
        insertText: '',
        selectionStart: effectiveStart,
        selectionEnd: effectiveEnd,
      },
      'forward',
      this.#plusErased || this.#erasesPlus(value, selectionStart, selectionEnd),
      this.#heldCallingCodeIndex,
    );

    this.#history.push(nextState);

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
    this.#setDefaultRegion(region);

    const current: InputControllerState = this.#history.current;
    const callingCode: string | null = this.#defaultCallingCode;
    // A field that shows the calling code takes the picked region's code and keeps the national digits.
    const rewrites: boolean = this.#config.display?.callingCodeInInput !== false && callingCode !== null;
    const value: string = rewrites ? '' : current.value;
    const caret: number = rewrites ? 0 : value.length;

    const nextState: InputControllerState = this.#resolveState(
      value,
      {
        insertText: rewrites ? `${callingCode}${current.snapshot.nationalDigits}` : '',
        selectionStart: caret,
        selectionEnd: caret,
      },
      'forward',
      this.#plusErased,
    );

    this.#history.push(nextState);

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
    const { value, selectionStart, selectionEnd, pendingText } = this.#history.current;
    // A pasted number still waiting for its calling code reads under the filters once it arrives.
    if (pendingText !== null) return toInputState(this.#history.current);

    // A pure re-render of the current value; the collapsed caret keeps the stored range out of the edit path.
    const nextState: InputControllerState = this.#resolveState(
      value,
      {
        insertText: '',
        selectionStart,
        selectionEnd: selectionStart,
      },
      'forward',
      this.#plusErased,
      this.#heldCallingCodeIndex,
    );
    // An unchanged render keeps the stored selection, which holds the caret still through a filter call.
    const renderedState: InputControllerState =
      nextState.value === value ? { ...nextState, selectionStart, selectionEnd } : nextState;
    this.#history.replaceCurrent(renderedState);
    return toInputState(this.#history.current);
  }

  getPhoneNumber(): PhoneNumber {
    this.#resolvePending();
    // A field still waiting for a calling code has no number to query. The error names the code, as a query of it does.
    const { pendingCallingCode } = this.#history.current;
    if (pendingCallingCode !== null) requireCallingCode(this.#awaitedCallingCodeIndex);

    // Selector mode resolves the displayed digits literally behind the seeded calling code, exactly as the state pipeline walks them.
    const resolved: ResolvedNumberState = resolveNumber({
      input: this.#history.current.value,
      hasLeadingPlus: true,
      seedCallingCodeIndex: this.#config.display?.callingCodeInInput === false ? this.#defaultCallingCodeIndex : -1,
      defaultRegionIndex: this.#defaultRegionIndex,
      regionFilter: this.#numberResolver.regionFilter,
      numberTypeFilter: this.#numberResolver.numberTypeFilter,
      strict: this.#config.strict === true,
    });

    return createPhoneNumber(toResolvedPhoneNumber(resolved, this.#defaultRegionIndex, null));
  }

  clearHistory(): void {
    this.#history.clearHistory();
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

  // A pending state waits for the calling code its digits completed, else for the default region's code, which digits spelling no code answer from.
  get #awaitedCallingCodeIndex(): number {
    const pendingCallingCodeIndex: number = this.#history.current.snapshot.pendingCallingCodeIndex;
    return pendingCallingCodeIndex !== -1 ? pendingCallingCodeIndex : this.#defaultCallingCodeIndex;
  }

  // A state left pending resolves on the next read once its calling code is installed, which lets an adapter wait on whenCallingCodeInstalled and read again.
  #resolvePending(): void {
    const current: InputControllerState = this.#history.current;
    if (current.pendingCallingCode === null) return;
    const pendingCallingCodeIndex: number = current.snapshot.pendingCallingCodeIndex;
    const awaitedCallingCodeIndex: number = this.#awaitedCallingCodeIndex;
    if (awaitedCallingCodeIndex === -1 || !getRegistry().isCallingCodeInstalled(awaitedCallingCodeIndex)) return;

    // A pasted number held as typed reads again as the paste it was.
    if (current.pendingText !== null) {
      this.#history.replaceCurrent(this.#resolveWholeText(current.pendingText));
      return;
    }

    // Digits edited behind a pasted calling code the field does not show make that code's main region the field's region, as the paste itself would have.
    if (
      this.#config.display?.callingCodeInInput === false &&
      pendingCallingCodeIndex !== -1 &&
      pendingCallingCodeIndex !== this.#defaultCallingCodeIndex
    ) {
      // The paste reader refuses a non-geographical calling code in a selector field. The pending code here names a region.
      const region: RegionCode | null =
        getRegistry().regionIds[resolvePrimaryRegionIndex(current.snapshot.callingCodeState, -1)] ?? null;
      if (region !== null) this.#setDefaultRegion(region);
    }

    this.#history.replaceCurrent(
      this.#resolveState(
        current.value,
        { insertText: '', selectionStart: current.selectionStart, selectionEnd: current.selectionStart },
        'forward',
        current.plusErased,
      ),
    );
  }

  get currentState(): InputState {
    this.#resolvePending();
    return toInputState(this.#history.current);
  }
}

/**
 * Creates an {@link InputController} that resolves the region from the value. The calling
 * code lives in the field unless `display.callingCodeInInput` is `false`, which requires
 * `defaultRegion`.
 *
 * @example
 * const controller = createInternationalInputController({});
 * controller.setValue('+14155550132');
 * // { value: '1 415-555-0132', region: 'US', selectionStart: 14, selectionEnd: 14 }
 */
export function createInternationalInputController(config: InternationalInputControllerConfig = {}): InputController {
  return new InternationalInputController(config);
}

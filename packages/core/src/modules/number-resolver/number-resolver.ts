import { BinaryFilter, NumberTypeFilter } from '@telixon/core/models';
import { getRegistry } from '@telixon/core/registry';
import { Registry } from '@telixon/core/registry/models';
import {
  getCallingCodeDigits,
  getCallingCodePrefixState,
  getPrefixCallingCodeIndex,
  NO_CALLING_CODE,
  PREFIX_DEAD,
  Segment,
  SEGMENT_DEAD,
  stepPrefix,
  stepSegment,
} from '@telixon/engine';
import { NumberResolverSnapshot } from './models';
import { stateMatchesFilters } from './utils/state-matches-filters';

// Reads a number one digit at a time. The walk starts in the prefix, where the digits spell a calling
// code; once the code is complete it crosses into that calling code's segment and every further digit is
// national. A digit with no transition, or one the filters reject, kills the walk; the digits after it
// still count as national, since verdicts and exact data are keyed by the deepest live state and the digit count.
export class NumberResolver {
  // The registry this resolver reads; a query compares it with the current one before reusing a cached resolver.
  readonly registry: Registry = getRegistry();

  // A prefix state until the calling code completes, then a segment state; SEGMENT_DEAD once the walk died.
  private _state: number = 0;

  // Segment of the completed calling code; null while the walk is still in the prefix, and while the code is not installed.
  private _segment: Segment | null = null;

  private _callingCodeIndex: number = -1;

  // The completed calling code whose segment is not installed, or -1. The walk stops at it and a query must not read past it.
  private _pendingCallingCodeIndex: number = -1;

  // Deepest non-dead segment state; 0 is the segment root, right after the calling code.
  private _endState: number = 0;

  private _nationalDigitString: string = '';

  private _callingCodeDigitString: string = '';

  private _callingCodeCompleted: boolean = false;

  // Prefix state after the last calling-code digit; -1 before the first one.
  private _callingCodeState: number = -1;

  private _regionFilter: BinaryFilter | null = null;

  private _numberTypeFilter: NumberTypeFilter | null = null;

  private _strict: boolean = false;

  private _seedingCallingCode: boolean = false;

  advance(digit: number): void {
    const digitChar: string = String.fromCharCode(48 + digit);

    if (this._state === SEGMENT_DEAD) {
      this._nationalDigitString += digitChar;
      return;
    }

    const filtersActive: boolean =
      !this._seedingCallingCode && (this._regionFilter !== null || this._numberTypeFilter !== null);
    const segment: Segment | null = this._segment;

    if (segment === null) {
      this.advanceInPrefix(digit, digitChar, filtersActive);
      return;
    }

    let state: number = stepSegment(segment, this._state, digit);
    if (
      state !== SEGMENT_DEAD &&
      filtersActive &&
      !stateMatchesFilters(segment, state, this._regionFilter, this._numberTypeFilter)
    ) {
      state = SEGMENT_DEAD;
    }

    this._state = state;
    if (state !== SEGMENT_DEAD) {
      this._endState = state;
    }
    this._nationalDigitString += digitChar;
  }

  // The digit extends the calling code. A dead step, or a prefix state under which the region filter allows nothing, kills the walk and the digit counts as national, like every digit after it.
  private advanceInPrefix(digit: number, digitChar: string, filtersActive: boolean): void {
    const { prefix } = this.registry;

    const state: number = stepPrefix(prefix, this._state, digit);
    if (
      state === PREFIX_DEAD ||
      (filtersActive && !stateMatchesFilters(null, state, this._regionFilter, this._numberTypeFilter))
    ) {
      this._state = SEGMENT_DEAD;
      this._nationalDigitString += digitChar;
      return;
    }

    this._callingCodeDigitString += digitChar;
    this._callingCodeState = state;

    const callingCodeIndex: number = getPrefixCallingCodeIndex(prefix, state);
    if (callingCodeIndex === NO_CALLING_CODE) {
      this._state = state;
      return;
    }

    // Calling codes are prefix-free: this digit completes one, and the walk continues at its segment's root.
    this._callingCodeIndex = callingCodeIndex;
    this._callingCodeCompleted = true;
    this._endState = 0;

    // A calling code whose segment is not installed stops the walk here; the digits after it count as national, like after a dead step, and the snapshot names the code.
    if (!this.registry.isCallingCodeInstalled(callingCodeIndex)) {
      this._pendingCallingCodeIndex = callingCodeIndex;
      this._state = SEGMENT_DEAD;
      return;
    }

    this._segment = this.registry.segmentOf(callingCodeIndex);
    this._state = 0;
  }

  // Seeds the walk at a complete calling code without spelling it through the prefix: its digits, the prefix state after its last digit, and its segment when installed.
  setCallingCodeIndex(callingCodeIndex: number): void {
    this.reset();
    const { metadata, prefix } = this.registry;

    this._callingCodeDigitString = getCallingCodeDigits(metadata, callingCodeIndex);
    this._callingCodeState = getCallingCodePrefixState(prefix, callingCodeIndex);
    this._callingCodeIndex = callingCodeIndex;
    this._callingCodeCompleted = true;

    if (!this.registry.isCallingCodeInstalled(callingCodeIndex)) {
      this._pendingCallingCodeIndex = callingCodeIndex;
      this._state = SEGMENT_DEAD;
      return;
    }

    this._segment = this.registry.segmentOf(callingCodeIndex);
  }

  setCallingCode(code: string): void {
    this.reset();

    // The seeded code is a fixed premise and walks past the filters. Exclusion still reports INVALID_CALLING_CODE.
    this._seedingCallingCode = true;
    for (let i = 0; i < code.length; i++) {
      this.advance(code.charCodeAt(i) - 48);
    }
    this._seedingCallingCode = false;
  }

  // Starts a walk in which no digit spells a calling code: every digit counts as national, as after a dead step, and the snapshot names no code.
  setNoCallingCode(): void {
    this.reset();
    this._state = SEGMENT_DEAD;
  }

  reset(): void {
    this._state = 0;
    this._segment = null;
    this._callingCodeIndex = -1;
    this._pendingCallingCodeIndex = -1;
    this._endState = 0;
    this._nationalDigitString = '';
    this._callingCodeDigitString = '';
    this._callingCodeCompleted = false;
    this._callingCodeState = -1;
  }

  getCallingCode(): string {
    return this._callingCodeDigitString;
  }

  getNationalNumber(): string {
    return this._nationalDigitString;
  }

  setRegionFilter(filter: BinaryFilter | null): void {
    this._regionFilter = filter;
  }

  setNumberTypeFilter(filter: NumberTypeFilter | null): void {
    this._numberTypeFilter = filter;
  }

  setStrict(strict: boolean): void {
    this._strict = strict;
  }

  get state(): number {
    return this._state;
  }

  get segment(): Segment | null {
    return this._segment;
  }

  get callingCodeIndex(): number {
    return this._callingCodeIndex;
  }

  get pendingCallingCodeIndex(): number {
    return this._pendingCallingCodeIndex;
  }

  get endState(): number {
    return this._endState;
  }

  get nationalNumberLength(): number {
    return this._nationalDigitString.length;
  }

  get callingCodeCompleted(): boolean {
    return this._callingCodeCompleted;
  }

  get callingCodeState(): number {
    return this._callingCodeState;
  }

  get regionFilter(): BinaryFilter | null {
    return this._regionFilter;
  }

  get numberTypeFilter(): NumberTypeFilter | null {
    return this._numberTypeFilter;
  }

  get snapshot(): NumberResolverSnapshot {
    return {
      segment: this._segment,
      callingCodeIndex: this._callingCodeIndex,
      pendingCallingCodeIndex: this._pendingCallingCodeIndex,
      endState: this._endState,
      callingCodeDigits: this._callingCodeDigitString,
      nationalDigits: this._nationalDigitString,
      callingCodeCompleted: this._callingCodeCompleted,
      callingCodeState: this._callingCodeState,
      regionFilter: this._regionFilter,
      numberTypeFilter: this._numberTypeFilter,
      strict: this._strict,
    };
  }
}

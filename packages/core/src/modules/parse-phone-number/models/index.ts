import { RegionCode } from '@telixon/engine';

/** Options for {@link parsePhoneNumber}. */
export interface ParsePhoneNumberOptions {
  /** Reads input with no leading `+` as a number of this region. Left out, such input spells no calling code and reports `INVALID_CALLING_CODE`. */
  defaultRegion?: RegionCode;
  /**
   * Restricts validity to `defaultRegion`; `isValid`, `getNumberType`, and `getValidationError`
   * follow it. No effect without `defaultRegion`; off by default.
   */
  strict?: boolean;
}

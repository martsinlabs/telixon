import { RegionCode } from '@telixon/engine';

// The install call for a calling code: its region module when a region names it, the non-geographical entry otherwise.
function describeInstall(region: RegionCode | null): string {
  return region === null
    ? 'installNonGeographicalCallingCodes() from @telixon/core/non-geographical'
    : `installRegions(${region}) from @telixon/core/regions/${region}`;
}

function describeFix(region: RegionCode | null, anyInstalled: boolean): string {
  const installOne = `Install it with ${describeInstall(region)}`;
  return anyInstalled
    ? `${installOne}.`
    : `${installOne}, or every calling code with installAllRegions() from @telixon/core/all.`;
}

/**
 * Thrown by a query that needs a calling code the application has not installed. Input controllers
 * never throw it from an edit; they report the code as `pendingCallingCode` and throw it from
 * `getPhoneNumber` while the code is pending.
 */
export class CallingCodeNotInstalledError extends Error {
  readonly name = 'CallingCodeNotInstalledError';

  /** The calling code the call needed, as digits without the `+`. Installing it resolves the error. */
  readonly callingCode: string;

  /** A region of the calling code: the one the call named, else the code's main region, `null` for a calling code no country owns. The module of any region of the code installs it. */
  readonly region: RegionCode | null;

  constructor(callingCode: string, region: RegionCode | null, anyInstalled: boolean) {
    super(`Calling code +${callingCode} is not installed. ${describeFix(region, anyInstalled)}`);
    this.callingCode = callingCode;
    this.region = region;
  }
}

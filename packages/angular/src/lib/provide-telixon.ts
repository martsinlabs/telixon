import { type EnvironmentProviders, makeEnvironmentProviders, provideEnvironmentInitializer } from '@angular/core';
import { installRegions, type PackedRegion } from '@telixon/core';

/**
 * Options for {@link provideTelixon}.
 *
 * - `regions`: the regions to install when the application starts, each imported from
 *   `@telixon/core/regions/<code>`. A field whose region is not installed waits for it.
 */
export type TelixonOptions = {
  regions?: readonly PackedRegion[];
};

/**
 * Add Telixon's providers to an Angular application.
 *
 * The regions given install when the application starts, on the server and in the browser alike. An
 * application serving every region calls `installAllRegions` from `@telixon/core/all` instead.
 *
 * ```ts
 * import US from '@telixon/core/regions/US';
 *
 * export const appConfig: ApplicationConfig = {
 *   providers: [provideTelixon({ regions: [US] })],
 * };
 * ```
 */
export function provideTelixon(options: TelixonOptions = {}): EnvironmentProviders {
  const regions: readonly PackedRegion[] = options.regions ?? [];
  return makeEnvironmentProviders([
    provideEnvironmentInitializer((): void => {
      if (regions.length > 0) installRegions(...regions);
    }),
  ]);
}

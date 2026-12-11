import { PLATFORM_ID, provideZonelessChangeDetection, type EnvironmentProviders, type Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { installRegions, type PackedRegion } from '@telixon/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideTelixon } from '../provide-telixon';

vi.mock('@telixon/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@telixon/core')>()),
  installRegions: vi.fn(),
}));

const install = vi.mocked(installRegions);

// The install is mocked, which lets any readonly string list stand for a packed region.
const US: PackedRegion = ['US'];
const GB: PackedRegion = ['GB'];

beforeEach(() => {
  install.mockClear();
});

afterEach(() => {
  TestBed.resetTestingModule();
});

function bootstrap(providers: Array<Provider | EnvironmentProviders>, platform: string = 'browser'): void {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection(), { provide: PLATFORM_ID, useValue: platform }, ...providers],
  });
  // The first injection runs the environment initializers.
  TestBed.inject(PLATFORM_ID);
}

describe('provideTelixon', () => {
  it('installs the given regions when the application starts', () => {
    bootstrap([provideTelixon({ regions: [US, GB] })]);

    expect(install).toHaveBeenCalledTimes(1);
    expect(install).toHaveBeenCalledWith(US, GB);
  });

  it('installs the regions on the server too', () => {
    bootstrap([provideTelixon({ regions: [US] })], 'server');

    expect(install).toHaveBeenCalledWith(US);
  });

  it('installs nothing without regions', () => {
    bootstrap([provideTelixon()]);

    expect(install).not.toHaveBeenCalled();
  });

  it('installs nothing without the provider', () => {
    bootstrap([]);

    expect(install).not.toHaveBeenCalled();
  });
});

import {
  findCallingCodeIndex,
  findRegionIndex,
  GENERAL_DESC_TYPE_ID,
  getNumberTypeName,
  getRegionCallingCodeIndex,
} from '@telixon/engine';
import allCallingCodes from '@telixon/engine/data/all-calling-codes.js';
import GB from '@telixon/engine/data/regions/GB.js';
import US from '@telixon/engine/data/regions/US.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Registry } from '../models';

// Each test gets a fresh registry with nothing installed: reset the process-wide singleton, then drive it.
async function createIsolatedRegistry(): Promise<Registry> {
  vi.resetModules();
  const registryModule = await import('../registry');
  registryModule.__resetRegistry();
  return registryModule.getRegistry();
}

function callingCodeIndexOf(registry: Registry, callingCode: number): number {
  return findCallingCodeIndex(registry.metadata, callingCode);
}

describe('DefaultRegistry', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('opens the directory with no calling code installed and answers region and calling-code lookups', async () => {
    const registry = await createIsolatedRegistry();

    expect(registry.anyCallingCodeInstalled).toBe(false);
    expect(registry.isCallingCodeInstalled(callingCodeIndexOf(registry, 1))).toBe(false);
    expect(registry.regionIds[findRegionIndex(registry.metadata, 'US')]).toBe('US');
    expect(getRegionCallingCodeIndex(registry.metadata, findRegionIndex(registry.metadata, 'CA'))).toBe(
      callingCodeIndexOf(registry, 1),
    );
    expect(getNumberTypeName(registry.metadata, GENERAL_DESC_TYPE_ID)).toBe('GENERAL_DESC');
    expect(registry.placeholders.digitPlaceholder).toHaveLength(1);
  });

  it('installs one calling code for every region of it and leaves the others uninstalled', async () => {
    const registry = await createIsolatedRegistry();
    const before = registry.metadata;

    registry.installCallingCodes([US]);

    expect(registry.metadata).not.toBe(before);
    expect(registry.anyCallingCodeInstalled).toBe(true);
    expect(registry.isCallingCodeInstalled(callingCodeIndexOf(registry, 1))).toBe(true);
    expect(registry.isCallingCodeInstalled(callingCodeIndexOf(registry, 44))).toBe(false);
    expect(registry.segmentOf(callingCodeIndexOf(registry, 1))).toBe(
      registry.segmentOf(callingCodeIndexOf(registry, 1)),
    );
    expect(registry.formatsOf(callingCodeIndexOf(registry, 1))).toBe(
      registry.formatsOf(callingCodeIndexOf(registry, 1)),
    );
  });

  it('installing a calling code again, or nothing, keeps the metadata as it is', async () => {
    const registry = await createIsolatedRegistry();
    registry.installCallingCodes([US]);
    const installed = registry.metadata;

    registry.installCallingCodes([US]);
    registry.installCallingCodes([]);

    expect(registry.metadata).toBe(installed);
  });

  it('settles a waiter once its calling code arrives, through either install path', async () => {
    const registry = await createIsolatedRegistry();
    const usIndex: number = callingCodeIndexOf(registry, 1);
    const gbIndex: number = callingCodeIndexOf(registry, 44);
    let usSettled = false;
    let gbSettled = false;
    const usWaiter: Promise<void> = registry.whenCallingCodeInstalled(usIndex).then(() => {
      usSettled = true;
    });
    const gbWaiter: Promise<void> = registry.whenCallingCodeInstalled(gbIndex).then(() => {
      gbSettled = true;
    });

    registry.installCallingCodes([US]);
    await usWaiter;
    expect(usSettled).toBe(true);
    expect(gbSettled).toBe(false);

    registry.installAllCallingCodes(allCallingCodes);
    await gbWaiter;
    expect(gbSettled).toBe(true);
    expect(registry.isCallingCodeInstalled(gbIndex)).toBe(true);
  });

  it('resolves at once for a calling code already installed and shares one promise per pending code', async () => {
    const registry = await createIsolatedRegistry();
    const gbIndex: number = callingCodeIndexOf(registry, 44);

    const first: Promise<void> = registry.whenCallingCodeInstalled(gbIndex);
    expect(registry.whenCallingCodeInstalled(gbIndex)).toBe(first);

    registry.installCallingCodes([GB]);
    await expect(first).resolves.toBeUndefined();
    await expect(registry.whenCallingCodeInstalled(gbIndex)).resolves.toBeUndefined();
  });

  it('keeps a segment unpacked from a single module when the rest is installed afterwards', async () => {
    const registry = await createIsolatedRegistry();
    registry.installCallingCodes([US]);
    const segment = registry.segmentOf(callingCodeIndexOf(registry, 1));

    registry.installAllCallingCodes(allCallingCodes);

    expect(registry.segmentOf(callingCodeIndexOf(registry, 1))).toBe(segment);
    expect(registry.installAllCallingCodes(allCallingCodes)).toBeUndefined();
  });
});

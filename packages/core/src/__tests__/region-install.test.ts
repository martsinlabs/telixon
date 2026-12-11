import GB from '@telixon/engine/data/regions/GB.js';
import US from '@telixon/engine/data/regions/US.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The public API with one region installed: a fresh registry per test, since the shared test setup installs every region.
async function loadCoreWithRegions(...regions: (typeof US)[]) {
  vi.resetModules();
  const registryModule = await import('../registry/registry');
  registryModule.__resetRegistry();
  const core = await import('../index');
  const all = await import('../index.all');
  const nonGeographical = await import('../index.non-geographical');
  core.installRegions(...regions);
  return {
    ...core,
    installAllRegions: all.installAllRegions,
    installNonGeographicalCallingCodes: nonGeographical.installNonGeographicalCallingCodes,
  };
}

describe('the public API with only US installed', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('reads every region of +1 and reports the rest as not installed', async () => {
    const core = await loadCoreWithRegions(US);

    expect(core.isRegionInstalled('US')).toBe(true);
    expect(core.isRegionInstalled('CA')).toBe(true);
    expect(core.isRegionInstalled('GB')).toBe(false);
    expect(core.parsePhoneNumber('+1 416 555 0123').getRegion()).toBe('CA');
    expect(core.parsePhoneNumber('(201) 555-0123', { defaultRegion: 'US' }).isValid()).toBe(true);
  });

  it('answers from the directory for anything that names no installed region', async () => {
    const core = await loadCoreWithRegions(US);

    expect(core.getCallingCodeForRegion('GB')).toBe('44');
    expect(core.REGION_CODES).toContain('GB');
    expect(core.parsePhoneNumber('+999 123').isValid()).toBe(false);
    expect(core.parsePhoneNumber('+4').isValid()).toBe(false);
    expect(core.parsePhoneNumber('+4').getRegion()).toBeNull();
  });

  it('throws CallingCodeNotInstalledError from a query that needs a region not installed', async () => {
    const core = await loadCoreWithRegions(US);

    const international = (): unknown => core.parsePhoneNumber('+44 20 7946 0958');
    expect(international).toThrow(core.CallingCodeNotInstalledError);
    try {
      international();
    } catch (error) {
      const notInstalled = error as InstanceType<typeof core.CallingCodeNotInstalledError>;
      expect(notInstalled.name).toBe('CallingCodeNotInstalledError');
      expect(notInstalled.region).toBe('GB');
      expect(notInstalled.callingCode).toBe('44');
      expect(notInstalled.message).toContain('installRegions(GB)');
      expect(notInstalled.message).toContain('@telixon/core/regions/GB');
    }

    expect(() => core.parsePhoneNumber('020 7946 0958', { defaultRegion: 'GB' })).toThrow(
      core.CallingCodeNotInstalledError,
    );
    expect(() => core.matchPhoneNumbers('+44 20 7946 0958', '+44 20 7946 0958')).toThrow(
      core.CallingCodeNotInstalledError,
    );
    expect(() => core.getPlaceholders('GB', 'MOBILE')).toThrow(core.CallingCodeNotInstalledError);
    expect(() => core.isNationalPrefixOptional('GB', 'MOBILE')).toThrow(core.CallingCodeNotInstalledError);
    expect(() => core.regionSupportsNumberTypes('GB', ['MOBILE'])).toThrow(core.CallingCodeNotInstalledError);
  });

  it('names the whole-engine install when no region is installed at all', async () => {
    const core = await loadCoreWithRegions();

    expect(() => core.parsePhoneNumber('+1 201 555 0123')).toThrow(
      'Calling code +1 is not installed. Install it with installRegions(US) from @telixon/core/regions/US, or every calling code with installAllRegions() from @telixon/core/all.',
    );
  });

  it('keeps an international controller alive on a region not installed and resolves it once the region arrives', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createInternationalInputController({});

    const pending = controller.setValue('+44 20 7946 0958');
    expect(pending.value).toBe('44 2079460958');
    expect(pending.region).toBe('GB');
    expect(pending.pendingCallingCode).toBe('44');
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);

    const typed = controller.insert(pending.value, '1', pending.value.length, pending.value.length);
    expect(typed.value).toBe('44 20794609581');
    expect(typed.pendingCallingCode).toBe('44');

    core.installRegions(GB);
    const resolved = controller.deleteBackward(typed.value, typed.value.length, typed.value.length);
    expect(resolved.value).toBe('44 20 7946 0958');
    expect(resolved.region).toBe('GB');
    expect(resolved.pendingCallingCode).toBeNull();
    expect(controller.getPhoneNumber().isValid()).toBe(true);
  });

  it('resolves a pending state on the next read after the region is installed', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createInternationalInputController({});
    controller.setValue('+44 20 7946 0958');

    const waited: Promise<void> = core.whenRegionInstalled('GB');
    core.installRegions(GB);
    await waited;

    expect(controller.currentState.value).toBe('44 20 7946 0958');
    expect(controller.currentState.pendingCallingCode).toBeNull();
  });

  it('starts a national controller of a region not installed in the pending state and brings it alive after the install', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createNationalInputController({ defaultRegion: 'GB' });

    const pending = controller.insert('', '020', 0, 0);
    expect(pending.value).toBe('020');
    expect(pending.region).toBe('GB');
    expect(pending.pendingCallingCode).toBe('44');
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);

    core.installRegions(GB);
    expect(controller.currentState.pendingCallingCode).toBeNull();
    const typed = controller.insert(controller.currentState.value, '7', 3, 3);
    expect(typed.value).toBe('020 7');
    expect(typed.pendingCallingCode).toBeNull();
  });

  it('resolves a pending national field when setValue repeats its raw digits after the region is installed', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createNationalInputController({ defaultRegion: 'GB' });
    const pending = controller.setValue('02079460958');
    expect(pending.pendingCallingCode).toBe('44');

    core.installRegions(GB);
    const resolved = controller.setValue(pending.value);
    expect(resolved.value).toBe('020 7946 0958');
    expect(resolved.pendingCallingCode).toBeNull();
    expect(controller.getPhoneNumber().isValid()).toBe(true);
  });

  it('resolves a pending international field when setValue repeats its value after the region is installed', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createInternationalInputController({});
    const pending = controller.setValue('+44 20 7946 0958');
    expect(pending.pendingCallingCode).toBe('44');

    core.installRegions(GB);
    const resolved = controller.setValue(pending.value);
    expect(resolved.value).toBe('44 20 7946 0958');
    expect(resolved.pendingCallingCode).toBeNull();
    expect(controller.getPhoneNumber().isValid()).toBe(true);
  });

  // A snapshot restored from history renders as a field whose region was installed all along.
  it('resolves pending national snapshots restored by undo and redo after the region is installed', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createNationalInputController({ defaultRegion: 'GB' });
    const partial = controller.setValue('0207946095');
    const typed = controller.insert(partial.value, '8', partial.value.length, partial.value.length);
    expect(typed.pendingCallingCode).toBe('44');

    core.installRegions(GB);
    const reference = core.createNationalInputController({ defaultRegion: 'GB' });
    const undone = controller.undo();
    expect(undone.pendingCallingCode).toBeNull();
    expect(undone.value).toBe(reference.setValue('0207946095').value);
    const redone = controller.redo();
    expect(redone.pendingCallingCode).toBeNull();
    expect(redone.value).toBe(reference.setValue('02079460958').value);
  });

  it('resolves pending international snapshots restored by undo and redo after the region is installed', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createInternationalInputController({});
    const partial = controller.setValue('+44 20 7946 095');
    const typed = controller.insert(partial.value, '8', partial.value.length, partial.value.length);
    expect(typed.pendingCallingCode).toBe('44');

    core.installRegions(GB);
    const reference = core.createInternationalInputController({});
    const undone = controller.undo();
    expect(undone.pendingCallingCode).toBeNull();
    expect(undone.value).toBe(reference.setValue('+44 20 7946 095').value);
    const redone = controller.redo();
    expect(redone.pendingCallingCode).toBeNull();
    expect(redone.value).toBe(reference.setValue('+44 20 7946 0958').value);
  });

  it('answers the same for an installed region before and after every region is installed', async () => {
    const core = await loadCoreWithRegions(US);
    const before = core.parsePhoneNumber('+1 201 555 0123');
    const summary = (number: typeof before) => [
      number.isValid(),
      number.getRegion(),
      number.getNumberType(),
      number.formatInternational(),
      number.formatNational(),
      number.formatE164(),
    ];
    const summaryBefore = summary(before);

    core.installAllRegions();

    expect(core.isRegionInstalled('GB')).toBe(true);
    expect(summary(core.parsePhoneNumber('+1 201 555 0123'))).toEqual(summaryBefore);
    expect(core.parsePhoneNumber('+44 20 7946 0958').isValid()).toBe(true);
  });

  it('throws CallingCodeNotInstalledError for international input spelling no calling code when the default region is not installed', async () => {
    const core = await loadCoreWithRegions(US);

    // No digit and a dead first digit answer the possibility checks from the default region's lengths.
    expect(() => core.parsePhoneNumber('+', { defaultRegion: 'GB' })).toThrow(core.CallingCodeNotInstalledError);
    expect(() => core.parsePhoneNumber('+0', { defaultRegion: 'GB' })).toThrow(core.CallingCodeNotInstalledError);
    expect(() => core.parsePhoneNumber('', { defaultRegion: 'GB' })).toThrow(core.CallingCodeNotInstalledError);

    // A live calling-code prefix and a number under an installed calling code never read the default region.
    expect(core.parsePhoneNumber('+4', { defaultRegion: 'GB' }).isPossibleWithReason()).toBe('INVALID_CALLING_CODE');
    expect(core.parsePhoneNumber('+1 201 555 0123', { defaultRegion: 'GB' }).isValid()).toBe(true);

    // Without a default region there is nothing to install.
    expect(core.parsePhoneNumber('+').isPossibleWithReason()).toBe('INVALID_CALLING_CODE');
    expect(core.parsePhoneNumber('+0').getValidationError()).toEqual({ kind: 'INVALID_CALLING_CODE' });
  });

  it('keeps an international field pending on its default region while the digits spell no calling code and resolves it after the install', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createInternationalInputController({ defaultRegion: 'GB', initialValue: '' });

    expect(controller.currentState).toMatchObject({ value: '', region: 'GB', pendingCallingCode: '44' });
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);

    expect(controller.setValue('+0').pendingCallingCode).toBe('44');
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);

    // A number under an installed calling code never waits for the default region.
    expect(controller.setValue('+1 201 555 0123').pendingCallingCode).toBeNull();
    expect(controller.getPhoneNumber().isValid()).toBe(true);

    expect(controller.setValue('').pendingCallingCode).toBe('44');

    core.installRegions(GB);
    const reference = core.createInternationalInputController({ defaultRegion: 'GB', initialValue: '' });
    expect(controller.currentState).toMatchObject({ value: '', region: 'GB', pendingCallingCode: null });
    expect(controller.getPhoneNumber().getValidationError()).toEqual(reference.getPhoneNumber().getValidationError());
  });

  it('keeps a national field pending on the calling code its digits dial through the IDD prefix and resolves it after the install', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createNationalInputController({ defaultRegion: 'US' });

    // The IDD prefix with a partial calling code waits for nothing.
    const partial = controller.setValue('0114');
    expect(partial.pendingCallingCode).toBeNull();
    expect(controller.getPhoneNumber().isValid()).toBe(false);

    const dialed = controller.insert(partial.value, '4', partial.value.length, partial.value.length);
    expect(dialed).toMatchObject({ value: '01144', region: 'US', pendingCallingCode: '44' });
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);

    const whole = controller.setValue('011 44 20 7946 0958');
    expect(whole).toMatchObject({ value: '011442079460958', region: 'US', pendingCallingCode: '44' });
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);

    // A number dialed into an installed calling code reads as that number.
    expect(controller.setValue('011 1 201 555 0123').pendingCallingCode).toBeNull();
    expect(controller.getPhoneNumber().getRegion()).toBe('US');

    controller.setValue('011 44 20 7946 0958');
    core.installRegions(GB);
    const reference = core.createNationalInputController({ defaultRegion: 'US' });
    expect(controller.currentState.pendingCallingCode).toBeNull();
    expect(controller.currentState.value).toBe(reference.setValue('011 44 20 7946 0958').value);
    expect(controller.getPhoneNumber().getRegion()).toBe('GB');
    expect(controller.getPhoneNumber().isValid()).toBe(true);
  });

  it('holds a pasted number of a region not installed in a selector field and reads it as the paste once the region is installed', async () => {
    const core = await loadCoreWithRegions(US);
    const selector = { defaultRegion: 'US', display: { callingCodeInInput: false } } as const;
    const controller = core.createInternationalInputController(selector);

    const pending = controller.setValue('+44 (0)20 7946 0958');
    expect(pending).toMatchObject({ value: '02079460958', region: 'GB', pendingCallingCode: '44' });
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);

    core.installRegions(GB);
    const reference = core.createInternationalInputController(selector);
    const expected = reference.setValue('+44 (0)20 7946 0958');
    expect(controller.currentState).toMatchObject({ value: expected.value, region: 'GB', pendingCallingCode: null });
    expect(controller.getPhoneNumber().formatE164()).toBe('+442079460958');

    // The adapter writes the resolved value back before the next edit, which the controller then maps onto it.
    const healed = controller.currentState;
    const typed = controller.insert(healed.value, '1', healed.value.length, healed.value.length);
    expect(typed.value).toBe(reference.insert(expected.value, '1', expected.value.length, expected.value.length).value);
  });

  it("holds a pasted number under the field's own calling code not installed and reads it as the paste once the code is installed", async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createNationalInputController({ defaultRegion: 'GB' });

    const pending = controller.setValue('+44 (0)20 7946 0958');
    expect(pending).toMatchObject({ value: '02079460958', region: 'GB', pendingCallingCode: '44' });
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);

    // A number under another calling code enters as typed digits, installed or not.
    const foreign = core.createNationalInputController({ defaultRegion: 'US' });
    const literal = foreign.setValue('+44 20 7946 0958');
    expect(literal.pendingCallingCode).toBeNull();

    core.installRegions(GB);
    const reference = core.createNationalInputController({ defaultRegion: 'GB' });
    const expected = reference.setValue('+44 (0)20 7946 0958');
    expect(controller.currentState).toMatchObject({ value: expected.value, region: 'GB', pendingCallingCode: null });
    expect(controller.getPhoneNumber().isValid()).toBe(true);
    expect(core.createNationalInputController({ defaultRegion: 'US' }).setValue('+44 20 7946 0958').value).toBe(
      literal.value,
    );
    expect(foreign.currentState.value).toBe(literal.value);
  });

  it('keeps a selector field on the calling code of a pending pasted number through edits and adopts its region after the install', async () => {
    const core = await loadCoreWithRegions(US);
    const selector = { defaultRegion: 'US', display: { callingCodeInInput: false } } as const;
    const controller = core.createInternationalInputController(selector);

    const pending = controller.setValue('+44 20 7946 095');
    const typed = controller.insert(pending.value, '8', pending.value.length, pending.value.length);
    expect(typed).toMatchObject({ value: '2079460958', region: 'GB', pendingCallingCode: '44' });
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);

    core.installRegions(GB);
    const reference = core.createInternationalInputController(selector);
    const expected = reference.setValue('+44 20 7946 0958');
    expect(controller.currentState).toMatchObject({ value: expected.value, region: 'GB', pendingCallingCode: null });
    expect(controller.getPhoneNumber().formatE164()).toBe('+442079460958');
  });

  it('reads a pasted number with a written trunk prefix as the paste once its region is installed', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createInternationalInputController({});

    const pending = controller.setValue('+44 (0)20 7946 0958');
    expect(pending).toMatchObject({ value: '44 02079460958', region: 'GB', pendingCallingCode: '44' });

    core.installRegions(GB);
    const reference = core.createInternationalInputController({});
    const expected = reference.setValue('+44 (0)20 7946 0958');
    expect(controller.currentState).toMatchObject({ value: expected.value, region: 'GB', pendingCallingCode: null });
    expect(controller.getPhoneNumber().formatE164()).toBe('+442079460958');
  });

  it('reads a pending pasted number restored by undo as the paste once its region is installed', async () => {
    const core = await loadCoreWithRegions(US);
    const selector = { defaultRegion: 'US', display: { callingCodeInInput: false } } as const;
    const controller = core.createInternationalInputController(selector);
    controller.setValue('+44 20 7946 0958');
    controller.setValue('+1 201 555 0123');

    core.installRegions(GB);
    const reference = core.createInternationalInputController(selector);
    const expected = reference.setValue('+44 20 7946 0958');
    expect(controller.undo()).toMatchObject({ value: expected.value, region: 'GB', pendingCallingCode: null });
    expect(controller.getPhoneNumber().formatE164()).toBe('+442079460958');
  });

  it('leaves a pasted number the field can never take to the literal read, installed or not', async () => {
    const core = await loadCoreWithRegions(US);
    const strict = { defaultRegion: 'US', strict: true, display: { callingCodeInInput: false } } as const;
    const pinned = core.createInternationalInputController(strict);
    const pinnedLiteral = pinned.setValue('+44 20 7946 0958');
    expect(pinnedLiteral.pendingCallingCode).toBeNull();

    const selector = { defaultRegion: 'US', display: { callingCodeInInput: false } } as const;
    const filtered = core.createInternationalInputController(selector);
    filtered.setRegionFilter(['US', 'CA']);
    const filteredLiteral = filtered.setValue('+44 20 7946 0958');
    expect(filteredLiteral.pendingCallingCode).toBeNull();

    core.installRegions(GB);
    expect(core.createInternationalInputController(strict).setValue('+44 20 7946 0958').value).toBe(
      pinnedLiteral.value,
    );
    expect(pinned.currentState.value).toBe(pinnedLiteral.value);
    const filteredReference = core.createInternationalInputController(selector);
    filteredReference.setRegionFilter(['US', 'CA']);
    expect(filteredReference.setValue('+44 20 7946 0958').value).toBe(filteredLiteral.value);
    expect(filtered.currentState.value).toBe(filteredLiteral.value);
  });

  it('rejects a wait on a region the engine does not know and reports it as not installed', async () => {
    const core = await loadCoreWithRegions(US);
    const unknown = 'ZZ' as (typeof core.REGION_CODES)[number];

    expect(core.isRegionInstalled(unknown)).toBe(false);
    await expect(core.whenRegionInstalled(unknown)).rejects.toThrow(RangeError);
  });
});

describe('calling codes with only US installed', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('answers isCallingCodeInstalled for the code installed and false for the rest', async () => {
    const core = await loadCoreWithRegions(US);

    expect(core.isCallingCodeInstalled('1')).toBe(true);
    expect(core.isCallingCodeInstalled('44')).toBe(false);
    expect(core.isCallingCodeInstalled('800')).toBe(false);
    expect(core.isCallingCodeInstalled('999')).toBe(false);
    expect(core.isCallingCodeInstalled('+1')).toBe(false);
  });

  it('settles whenCallingCodeInstalled after the install and rejects a code the engine does not know', async () => {
    const core = await loadCoreWithRegions(US);

    await expect(core.whenCallingCodeInstalled('1')).resolves.toBeUndefined();

    let settled = false;
    const waited: Promise<void> = core.whenCallingCodeInstalled('44').then((): void => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    core.installRegions(GB);
    await waited;
    expect(settled).toBe(true);

    await expect(core.whenCallingCodeInstalled('999')).rejects.toThrow(RangeError);
    await expect(core.whenCallingCodeInstalled('+44')).rejects.toThrow(RangeError);
  });

  it('holds a number of a non-geographical calling code as pending and reads it once the nine codes are installed', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createInternationalInputController({});

    const pending = controller.setValue('+800 1234 5678');
    expect(pending).toMatchObject({ value: '800 12345678', region: null, pendingCallingCode: '800' });
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);
    try {
      controller.getPhoneNumber();
    } catch (error) {
      const notInstalled = error as InstanceType<typeof core.CallingCodeNotInstalledError>;
      expect(notInstalled.callingCode).toBe('800');
      expect(notInstalled.region).toBeNull();
      expect(notInstalled.message).toContain(
        'installNonGeographicalCallingCodes() from @telixon/core/non-geographical',
      );
    }

    core.installNonGeographicalCallingCodes();
    expect(core.isCallingCodeInstalled('800')).toBe(true);
    expect(controller.currentState).toMatchObject({ value: '800 1234 5678', region: null, pendingCallingCode: null });
    const phoneNumber = controller.getPhoneNumber();
    expect(phoneNumber.getRegion()).toBeNull();
    expect(phoneNumber.getCallingCode()).toBe('800');
    expect(phoneNumber.isValid()).toBe(true);
  });

  it('keeps a national field pending on a non-geographical calling code dialed through the IDD prefix and reads it once the nine codes are installed', async () => {
    const core = await loadCoreWithRegions(US);
    const controller = core.createNationalInputController({ defaultRegion: 'US' });

    const dialed = controller.setValue('011 800 1234 5678');
    expect(dialed).toMatchObject({ value: '01180012345678', region: 'US', pendingCallingCode: '800' });
    expect(() => controller.getPhoneNumber()).toThrow(core.CallingCodeNotInstalledError);
    expect(() => core.parsePhoneNumber('011 800 1234 5678', { defaultRegion: 'US' })).toThrow(
      'Calling code +800 is not installed. Install it with installNonGeographicalCallingCodes() from @telixon/core/non-geographical.',
    );

    core.installNonGeographicalCallingCodes();
    expect(controller.currentState).toMatchObject({ value: '01180012345678', region: 'US', pendingCallingCode: null });
    const phoneNumber = controller.getPhoneNumber();
    expect(phoneNumber.isValid()).toBe(true);
    expect(phoneNumber.getRegion()).toBeNull();
    expect(phoneNumber.formatE164()).toBe('+80012345678');
  });

  it('leaves a pasted non-geographical number to the literal read in a selector field, installed or not', async () => {
    const core = await loadCoreWithRegions(US);
    const selector = { defaultRegion: 'US', display: { callingCodeInInput: false } } as const;
    const controller = core.createInternationalInputController(selector);

    const literal = controller.setValue('+800 1234 5678');
    expect(literal).toMatchObject({ value: '80012345678', region: 'US', pendingCallingCode: null });
    expect(controller.getPhoneNumber().getCallingCode()).toBe('1');

    core.installNonGeographicalCallingCodes();
    expect(controller.currentState.value).toBe(literal.value);
    expect(core.createInternationalInputController(selector).setValue('+800 1234 5678').value).toBe(literal.value);
  });

  it('settles whenCallingCodeInstalled for a non-geographical calling code once the entry installs it', async () => {
    const core = await loadCoreWithRegions(US);

    let settled = false;
    const waited: Promise<void> = core.whenCallingCodeInstalled('800').then((): void => {
      settled = true;
    });
    await Promise.resolve();
    expect(settled).toBe(false);
    core.installNonGeographicalCallingCodes();
    await waited;
    expect(settled).toBe(true);
    expect(core.isCallingCodeInstalled('979')).toBe(true);
  });
});

describe('the non-geographical entry', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  const NON_GEOGRAPHICAL_CALLING_CODES = ['800', '808', '870', '878', '881', '882', '883', '888', '979'];

  it('installs the nine non-geographical calling codes and nothing else', async () => {
    const core = await loadCoreWithRegions();
    core.installNonGeographicalCallingCodes();

    for (const callingCode of NON_GEOGRAPHICAL_CALLING_CODES) {
      expect(core.isCallingCodeInstalled(callingCode)).toBe(true);
    }
    expect(core.isCallingCodeInstalled('1')).toBe(false);
    expect(core.isRegionInstalled('US')).toBe(false);

    const phoneNumber = core.parsePhoneNumber('+800 1234 5678');
    expect(phoneNumber.isValid()).toBe(true);
    expect(phoneNumber.getRegion()).toBeNull();
    expect(phoneNumber.getCallingCode()).toBe('800');
    expect(phoneNumber.formatInternational()).toBe('+800 1234 5678');
    expect(() => core.parsePhoneNumber('+1 201 555 0123')).toThrow(
      'Calling code +1 is not installed. Install it with installRegions(US) from @telixon/core/regions/US.',
    );
  });

  it('changes nothing when called again', async () => {
    const core = await loadCoreWithRegions(US);
    core.installNonGeographicalCallingCodes();
    core.installNonGeographicalCallingCodes();

    expect(core.isCallingCodeInstalled('800')).toBe(true);
    expect(core.isCallingCodeInstalled('1')).toBe(true);
    expect(core.parsePhoneNumber('+1 201 555 0123').isValid()).toBe(true);
    expect(core.parsePhoneNumber('+800 1234 5678').isValid()).toBe(true);
  });
});

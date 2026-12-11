import { installAllRegions } from '@telixon/core/index.all';
import { __resetRegistry } from '@telixon/core/registry/registry';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { defineTelixonElements } from '../../define';
import { TelixonPhoneFieldElement } from '../telixon-phone-field-element';

// The shared setup installs every region. This file empties the registry first, which leaves every calling code pending until installAllRegions runs again.
beforeAll(() => {
  __resetRegistry();
  defineTelixonElements();
});
afterEach(() => document.body.replaceChildren());

describe('telixon-phone-field: a calling code the application has not installed', () => {
  it('carries the pending-calling-code state and holds the digits until the code is installed', async () => {
    const form: HTMLFormElement = document.createElement('form');
    form.innerHTML = '<telixon-phone-field name="phone" default-region="US"><input type="tel" /></telixon-phone-field>';
    document.body.append(form);
    const field: Element | null = form.querySelector('telixon-phone-field');
    if (!(field instanceof TelixonPhoneFieldElement)) throw new Error('No phone field.');
    await vi.waitFor(() => expect(field.phone).not.toBeNull());
    const input: HTMLInputElement | null = field.inputElement;
    if (input === null) throw new Error('No input.');

    await userEvent.type(input, '4155550132');
    await vi.waitFor(() => expect(field.matches(':state(pending-calling-code)')).toBe(true));
    expect(field.phone?.getState().pendingCallingCode).toBe('1');
    expect(field.value).toBeNull();
    expect(input.value).toContain('4155550132');

    installAllRegions();
    await vi.waitFor(() => expect(field.matches(':state(pending-calling-code)')).toBe(false));
    expect(field.phone?.getState().pendingCallingCode).toBeNull();
    expect(field.value).toBe('+14155550132');
  });
});

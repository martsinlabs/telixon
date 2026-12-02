import { describe, expect, it, vi } from 'vitest';
import { defineTelixonElements } from '../define-telixon-elements';

// Each browser test file gets its own iframe and custom element registry, which lets the elements here be created before defineTelixonElements() runs.
describe('defineTelixonElements', () => {
  it('applies properties set on the elements before they were defined', async () => {
    document.body.innerHTML =
      '<telixon-phone-field default-region="US"><input type="tel" /></telixon-phone-field><telixon-region-picker></telixon-region-picker><telixon-flag></telixon-flag>';
    const field = document.querySelector('telixon-phone-field');
    const picker = document.querySelector('telixon-region-picker');
    const flag = document.querySelector('telixon-flag');
    const input = document.querySelector('input');
    if (field === null || picker === null || flag === null || input === null) throw new Error('No elements.');

    field.options = { mode: 'international', defaultRegion: 'GB', display: { callingCodeInInput: false } };
    field.value = '+442071838750';
    field.name = 'phone';
    field.required = true;
    picker.forElement = field;
    picker.popupOffset = { x: 0, y: 8 };
    flag.region = 'GB';

    defineTelixonElements();

    expect(field.getAttribute('name')).toBe('phone');
    expect(field.hasAttribute('required')).toBe(true);
    expect(field.options.defaultRegion).toBe('GB');
    expect(field.value).toBe('+442071838750');
    expect(picker.forElement).toBe(field);
    expect(picker.popupOffset).toEqual({ x: 0, y: 8 });
    expect(flag.getAttribute('region')).toBe('GB');

    await vi.waitFor(() => expect(field.phone).not.toBeNull());
    expect(field.state?.region).toBe('GB');
    expect(input.value).toBe('20 7183 8750');
    await vi.waitFor(() => expect(picker.picker).not.toBeNull());
    expect(picker.shadowRoot?.querySelector('telixon-flag')?.getAttribute('region')).toBe('GB');
  });
});

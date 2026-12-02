import { describe, expect, it } from 'vitest';
import { upgradeProperties } from '../upgrade-properties';

class Upgraded extends HTMLElement {
  written: string[] = [];
  private labelProperty: string = '';

  constructor() {
    super();
    upgradeProperties(this, ['label']);
  }

  get label(): string {
    return this.labelProperty;
  }

  set label(label: string) {
    this.labelProperty = label;
    this.written.push(label);
  }
}

describe('upgradeProperties', () => {
  it('sends a property set before the definition through its setter and touches nothing else', () => {
    const element: HTMLElement = document.createElement('x-upgrade-test');
    Object.assign(element, { label: 'before' });
    document.body.append(element);

    customElements.define('x-upgrade-test', Upgraded);
    if (!(element instanceof Upgraded)) throw new Error('No upgrade.');

    expect(element.written).toEqual(['before']);
    expect(element.label).toBe('before');
    expect(Object.prototype.hasOwnProperty.call(element, 'label')).toBe(false);

    const fresh: Upgraded = new Upgraded();
    expect(fresh.written).toEqual([]);
  });
});

/**
 * Runs at the end of each element's constructor. The problem it solves starts before the library's
 * script has run. A page may assign a property early, for example `field.value = '+442071838750'`
 * before `customElements.define` has registered the tag. At that point the browser treats the tag as a
 * plain HTMLElement with no `value` accessor on it. The assignment therefore lands as an ordinary data
 * property stored on the element object itself.
 *
 * Once `define` runs, the browser upgrades the element and gives it the element class as its
 * prototype, where the real `value` getter and setter live. JavaScript looks on the object before the
 * prototype, which leaves the early data property sitting in front of the setter. Reads return the
 * stored value while writes never reach the setter. The element never acts on what the page assigned.
 *
 * For each listed property this function checks whether the element carries such a data property.
 * If it does, the property is deleted and its value assigned again. The lookup now reaches the setter
 * on the prototype, which handles the value as if the page had assigned it after the definition.
 * Properties the page never touched are left alone.
 */
export function upgradeProperties<Element extends HTMLElement, Key extends keyof Element>(
  element: Element,
  keys: readonly Key[],
): void {
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(element, key)) continue;
    const value: Element[Key] = element[key];
    Reflect.deleteProperty(element, key);
    element[key] = value;
  }
}

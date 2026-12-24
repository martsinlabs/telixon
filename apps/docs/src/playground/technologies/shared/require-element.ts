/** The one element the selector names, checked against its class. The generated markup always carries it. */
export function requireElement<T extends Element>(root: ParentNode, selector: string, type: new () => T): T {
  const element: Element | null = root.querySelector(selector);
  if (!(element instanceof type)) throw new Error(`The preview lacks ${selector}.`);
  return element;
}

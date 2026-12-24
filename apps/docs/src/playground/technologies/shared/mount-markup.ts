/**
 * Puts the generated markup and stylesheet into the stage, which the pair takes over. The stylesheet
 * travels in a `<style>` beside the markup. The preview then shows exactly the two files the code
 * panel shows. The returned function takes the pair out again, for the field's `destroy`.
 */
export function mountMarkup(container: HTMLElement, markup: string, styles: string): () => void {
  const style: HTMLStyleElement = document.createElement('style');
  style.textContent = styles;
  container.innerHTML = markup;
  container.prepend(style);
  const nodes: ChildNode[] = Array.from(container.childNodes);
  return (): void => {
    for (const node of nodes) node.remove();
  };
}

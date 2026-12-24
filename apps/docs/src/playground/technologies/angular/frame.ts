import { DEMO_NOT_BUILT_MESSAGE, DEMO_SCRIPT_URL, DEMO_STYLES_URL, DEMO_TAG, PICKER_POPUP_SELECTOR } from './constants';

const FRAME_CLASS = 'demo-frame';
const WINDOW_CLASS = 'demo-frame__window';
const FRAME_TITLE = 'Angular phone field';
const THEME_ATTRIBUTE = 'data-theme';
/** The room the popup's shadow takes below its box. */
const POPUP_SHADOW_ROOM = 20;
/** The room around the field for its focus ring, which paints outside the border box. The wrapper gives it back to the page flow. */
const RING_ROOM = 2;

/** A standards-mode document showing through to the page. Without the doctype the body would fill the frame. */
const FRAME_DOCUMENT = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      html, body { margin: 0; overflow: hidden; background: transparent; }
      body { padding: ${RING_ROOM}px; }
    </style>
  </head>
  <body></body>
</html>
`;

/**
 * The document the Angular demo renders into. The Angular components render `<telixon-region-picker>`
 * and `<telixon-flag>` as plain elements, which the web components tab defines as custom elements in
 * the page. A definition never leaves a document, which is why the demo gets a document of its own.
 */
export interface DemoFrame {
  readonly document: Document;
  /** The body, where the demo element goes. */
  readonly body: HTMLElement;
}

interface LiveFrame extends DemoFrame {
  readonly iframe: HTMLIFrameElement;
  dispose(): void;
}

// One frame at a time. A remount within the tab reuses it, which keeps the bundle's start-up out of
// every panel change. Another tab's mount clears the container together with the frame.
let liveFrame: Promise<LiveFrame> | null = null;

/** The frame document carries the page's theme, which `light-dark()` in the demo's stylesheet follows. */
function mirrorTheme(frameDocument: Document): void {
  const root: HTMLElement = document.documentElement;
  const theme: string | null = root.getAttribute(THEME_ATTRIBUTE);
  if (theme === null) frameDocument.documentElement.removeAttribute(THEME_ATTRIBUTE);
  else frameDocument.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
  frameDocument.documentElement.style.colorScheme = getComputedStyle(root).colorScheme;
}

/** The frame types in the page's font. */
function mirrorFont(frameDocument: Document, container: HTMLElement): void {
  const font: CSSStyleDeclaration = getComputedStyle(container);
  frameDocument.body.style.fontFamily = font.fontFamily;
  frameDocument.body.style.fontSize = font.fontSize;
  frameDocument.body.style.lineHeight = font.lineHeight;
}

/** Loads the demo bundle into the frame. The promise settles once the element is defined, or the script fails. */
function loadDemo(frameDocument: Document, view: Window): Promise<void> {
  return new Promise<void>((resolve, reject): void => {
    const link: HTMLLinkElement = frameDocument.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL(DEMO_STYLES_URL, location.href).href;
    const script: HTMLScriptElement = frameDocument.createElement('script');
    script.type = 'module';
    script.src = new URL(DEMO_SCRIPT_URL, location.href).href;
    script.addEventListener('error', (): void => reject(new Error(DEMO_NOT_BUILT_MESSAGE)));
    frameDocument.head.append(link, script);
    void view.customElements.whenDefined(DEMO_TAG).then((): void => resolve());
  });
}

/** The frame's document once the frame has loaded its own markup. */
function loadFrame(iframe: HTMLIFrameElement): Promise<void> {
  return new Promise<void>((resolve): void => {
    iframe.addEventListener('load', (): void => resolve(), { once: true });
    iframe.srcdoc = FRAME_DOCUMENT;
  });
}

async function createFrame(container: HTMLElement): Promise<LiveFrame> {
  const wrapper: HTMLDivElement = document.createElement('div');
  wrapper.className = FRAME_CLASS;
  wrapper.style.margin = `-${RING_ROOM}px`;
  const iframe: HTMLIFrameElement = document.createElement('iframe');
  iframe.className = WINDOW_CLASS;
  iframe.title = FRAME_TITLE;
  wrapper.append(iframe);
  container.replaceChildren(wrapper);

  try {
    await loadFrame(iframe);
    const view: Window | null = iframe.contentWindow;
    const frameDocument: Document | null = iframe.contentDocument;
    if (view === null || frameDocument === null) throw new Error('The preview frame has no document.');
    mirrorFont(frameDocument, container);
    mirrorTheme(frameDocument);

    // The wrapper keeps the field's height in the page flow. The frame itself reaches down to the
    // open popup, which the top layer of the frame's own viewport would otherwise clip.
    const fit = (): void => {
      const content: number = Math.ceil(frameDocument.body.getBoundingClientRect().height);
      let extent: number = content;
      for (const popup of frameDocument.querySelectorAll(PICKER_POPUP_SELECTOR)) {
        const box: DOMRect = popup.getBoundingClientRect();
        if (box.height > 0) extent = Math.max(extent, box.bottom + POPUP_SHADOW_ROOM);
      }
      wrapper.style.height = `${content}px`;
      iframe.style.height = `${Math.ceil(extent)}px`;
    };
    // The height follows the rendered field, the popup's `hidden` and `style`, and the width of the frame.
    const layoutObserver = new MutationObserver(fit);
    layoutObserver.observe(frameDocument.body, {
      subtree: true,
      childList: true,
      attributeFilter: ['hidden', 'style'],
    });
    view.addEventListener('resize', fit);
    const themeObserver = new MutationObserver((): void => mirrorTheme(frameDocument));
    themeObserver.observe(document.documentElement, { attributeFilter: [THEME_ATTRIBUTE] });
    const dispose = (): void => {
      layoutObserver.disconnect();
      view.removeEventListener('resize', fit);
      themeObserver.disconnect();
      wrapper.remove();
    };

    try {
      await loadDemo(frameDocument, view);
    } catch (error: unknown) {
      dispose();
      throw error;
    }
    return { document: frameDocument, body: frameDocument.body, iframe, dispose };
  } catch (error: unknown) {
    wrapper.remove();
    throw error;
  }
}

/** The frame inside `container` with the demo element defined, opened on the first call and reused after. */
export async function openDemoFrame(container: HTMLElement): Promise<DemoFrame> {
  const existing: LiveFrame | null = liveFrame === null ? null : await liveFrame.catch((): null => null);
  if (existing !== null && container.contains(existing.iframe)) return existing;
  existing?.dispose();
  const opening: Promise<LiveFrame> = createFrame(container);
  liveFrame = opening;
  try {
    return await opening;
  } catch (error: unknown) {
    if (liveFrame === opening) liveFrame = null;
    throw error;
  }
}

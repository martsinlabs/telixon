import type { HighlighterCore } from '@shikijs/core';
import { telixonDarkTheme, telixonLightTheme } from '../../code-themes.mjs';
import type { CodeLanguage } from '../models';

// The grammars, the engine, and the themes load on the first request, after the page is interactive.
let highlighterPromise: Promise<HighlighterCore> | null = null;

async function createHighlighter(): Promise<HighlighterCore> {
  const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
    import('@shikijs/core'),
    import('@shikijs/engine-javascript'),
  ]);
  return createHighlighterCore({
    themes: [telixonLightTheme, telixonDarkTheme],
    langs: [
      import('@shikijs/langs/html'),
      import('@shikijs/langs/typescript'),
      import('@shikijs/langs/javascript'),
      import('@shikijs/langs/css'),
      import('@shikijs/langs/angular-html'),
      import('@shikijs/langs/angular-ts'),
    ],
    engine: createJavaScriptRegexEngine(),
  });
}

/**
 * The code as highlighted HTML, with both site themes as CSS custom properties on every token. The
 * page picks one of them by its `data-theme`.
 */
export async function highlight(code: string, language: CodeLanguage): Promise<string> {
  highlighterPromise ??= createHighlighter();
  const highlighter: HighlighterCore = await highlighterPromise;
  return highlighter.codeToHtml(code, {
    lang: language,
    themes: { light: telixonLightTheme.name, dark: telixonDarkTheme.name },
    defaultColor: false,
  });
}

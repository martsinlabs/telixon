import { installAllRegions } from '@telixon/core/all';
import { highlight, installCommandWords, type InstallCommandWord } from './code';
import { readConfig, writeConfig } from './config';
import { DEFAULT_CONFIG } from './constants';
import type {
  CodeFile,
  FieldHandle,
  FieldReadout,
  PlaygroundConfig,
  ScriptLanguage,
  Technology,
  TechnologyModule,
} from './models';
import { renderPanel, type PanelView } from './panel';
import { describeVerdict } from './readout';
import { TECHNOLOGIES, technologyById } from './technologies';
import { requireElement } from './technologies/shared';

const SCRIPT_PARAM = 'script';
const JAVASCRIPT_PARAM_VALUE = 'js';
const INSTALL_PROMPT = '$ ';
const INSTALL_WORD_CLASS = 'install-word';
const INSTALL_PROMPT_CLASS = 'install-prompt';
const ARIA_LABEL = 'aria-label';
const COPIED_LABEL = 'Copied!';
const COPIED_ATTRIBUTE = 'data-copied';
const COPIED_MS = 1300;

/** The elements the page provides. The playground renders into them and never looks them up again. */
interface PlaygroundDom {
  readonly technologyTabs: HTMLElement;
  readonly configPanel: HTMLElement;
  readonly preview: HTMLElement;
  readonly previewNote: HTMLElement;
  readonly undo: HTMLButtonElement;
  readonly redo: HTMLButtonElement;
  readonly validPill: HTMLElement;
  readonly formRow: HTMLElement;
  readonly fileTabs: HTMLElement;
  readonly scriptToggle: HTMLElement;
  readonly code: HTMLElement;
  readonly copyCode: HTMLButtonElement;
  readonly installCommand: HTMLElement;
  readonly copyInstall: HTMLButtonElement;
  readonly installDocs: HTMLAnchorElement;
  readonly reset: HTMLButtonElement;
  readonly share: HTMLButtonElement;
}

function collectDom(): PlaygroundDom {
  return {
    technologyTabs: requireElement(document, '#technology-tabs', HTMLElement),
    configPanel: requireElement(document, '#config-panel', HTMLElement),
    preview: requireElement(document, '#preview', HTMLElement),
    previewNote: requireElement(document, '#preview-note', HTMLElement),
    undo: requireElement(document, '#undo', HTMLButtonElement),
    redo: requireElement(document, '#redo', HTMLButtonElement),
    validPill: requireElement(document, '#valid-pill', HTMLElement),
    formRow: requireElement(document, '#row-form', HTMLElement),
    fileTabs: requireElement(document, '#file-tabs', HTMLElement),
    scriptToggle: requireElement(document, '#script-toggle', HTMLElement),
    code: requireElement(document, '#code', HTMLElement),
    copyCode: requireElement(document, '#copy-code', HTMLButtonElement),
    installCommand: requireElement(document, '#install-command', HTMLElement),
    copyInstall: requireElement(document, '#copy-install', HTMLButtonElement),
    installDocs: requireElement(document, '#install-docs', HTMLAnchorElement),
    reset: requireElement(document, '#reset', HTMLButtonElement),
    share: requireElement(document, '#share', HTMLButtonElement),
  };
}

/** Writes a stat cell. An empty text shows the dash of the empty state. */
function setStat(id: string, text: string | null): HTMLElement {
  const cell: HTMLElement = requireElement(document, `#${id}`, HTMLElement);
  cell.textContent = text ?? '';
  cell.classList.toggle('empty', text === null || text === '');
  return cell;
}

/** Arrow keys move between the tabs of a tablist and activate the one they land on. */
function wireTablist(tablist: HTMLElement): void {
  tablist.addEventListener('keydown', (event: KeyboardEvent): void => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    const tabs: HTMLButtonElement[] = Array.from(tablist.querySelectorAll('button[role="tab"]'));
    const index: number = tabs.findIndex((tab: HTMLButtonElement): boolean => tab === document.activeElement);
    if (index === -1) return;
    event.preventDefault();
    const step: number = event.key === 'ArrowRight' ? 1 : -1;
    const next: HTMLButtonElement = tabs[(index + step + tabs.length) % tabs.length];
    next.focus();
    next.click();
  });
}

/** A copy button keeps its name where it was given: in aria-label for an icon button, in its text otherwise. */
function labelCopyButton(button: HTMLButtonElement, label: string): void {
  if (button.hasAttribute(ARIA_LABEL)) {
    button.setAttribute(ARIA_LABEL, label);
    return;
  }
  button.textContent = label;
}

function wireCopy(button: HTMLButtonElement, text: () => string): void {
  const idleLabel: string = button.getAttribute(ARIA_LABEL) ?? button.textContent ?? '';
  let timer = 0;
  button.addEventListener('click', (): void => {
    void navigator.clipboard.writeText(text());
    labelCopyButton(button, COPIED_LABEL);
    button.setAttribute(COPIED_ATTRIBUTE, '');
    window.clearTimeout(timer);
    timer = window.setTimeout((): void => {
      labelCopyButton(button, idleLabel);
      button.removeAttribute(COPIED_ATTRIBUTE);
    }, COPIED_MS);
  });
}

/** Brings the playground to life on the page. */
export function startPlayground(): void {
  // The playground offers every region, which one install covers.
  installAllRegions();

  const dom: PlaygroundDom = collectDom();
  const initialParams = new URLSearchParams(location.search);
  let config: PlaygroundConfig = readConfig(initialParams);
  let technology: TechnologyModule = technologyById(config.technology);
  // The visitor's language choice, kept across the tabs with one language.
  let preferredScript: ScriptLanguage =
    initialParams.get(SCRIPT_PARAM) === JAVASCRIPT_PARAM_VALUE ? 'javascript' : 'typescript';
  let handle: FieldHandle | null = null;
  let unsubscribe: () => void = (): void => undefined;
  let mountToken = 0;
  let highlightToken = 0;
  let activeFileIndex = 0;
  let activeFile: CodeFile | null = null;
  let panel: PanelView | null = null;

  const script = (): ScriptLanguage =>
    technology.scriptLanguages.includes(preferredScript) ? preferredScript : technology.scriptLanguages[0];

  const writeUrl = (): void => {
    const params: URLSearchParams = writeConfig(config, technology.keys);
    if (script() === 'javascript') params.set(SCRIPT_PARAM, JAVASCRIPT_PARAM_VALUE);
    const query: string = params.toString();
    history.replaceState(null, '', query === '' ? location.pathname : `${location.pathname}?${query}`);
  };

  const renderTechnologyTabs = (): void => {
    for (const tab of dom.technologyTabs.querySelectorAll('button[role="tab"]')) {
      const selected: boolean = tab.getAttribute('data-technology') === technology.id;
      tab.setAttribute('aria-selected', String(selected));
      tab.setAttribute('tabindex', selected ? '0' : '-1');
    }
  };

  const renderReadout = (): void => {
    const readout: FieldReadout | null = handle?.readout() ?? null;
    const number = readout?.number ?? null;
    const valid: boolean = number?.isValid() ?? false;
    const error = number?.getValidationError() ?? null;

    setStat('st-value', readout === null || readout.value === '' ? null : JSON.stringify(readout.value));
    setStat('st-caret', readout === null ? null : `${readout.selectionStart}, ${readout.selectionEnd}`);
    setStat('st-region', readout?.region ?? null);
    const verdict: HTMLElement = setStat(
      'st-verdict',
      readout === null
        ? null
        : readout.pendingCallingCode !== null
          ? `PENDING_CALLING_CODE, +${readout.pendingCallingCode} is not installed`
          : error === null
            ? 'valid'
            : describeVerdict(error),
    );
    verdict.dataset.tone = error === null && readout?.pendingCallingCode === null ? 'valid' : 'error';
    setStat('st-e164', number?.isPossible() ? number.formatE164() : null);
    setStat('st-national', valid && number !== null ? number.formatNational() : null);
    setStat('st-international', valid && number !== null ? number.formatInternational() : null);
    setStat('st-type', valid && number !== null ? number.getNumberType() : null);

    const formValue: string | null | undefined = readout?.formValue;
    dom.formRow.hidden = formValue === undefined;
    setStat('st-form', formValue === undefined ? null : JSON.stringify(formValue));

    dom.undo.disabled = !(handle?.canUndo() ?? false);
    dom.redo.disabled = !(handle?.canRedo() ?? false);
    dom.validPill.classList.toggle('on', valid);
  };

  const renderFileTabs = (files: readonly CodeFile[]): void => {
    const buttons: HTMLButtonElement[] = Array.from(dom.fileTabs.querySelectorAll('button[role="tab"]'));
    if (buttons.length !== files.length) {
      dom.fileTabs.replaceChildren(
        ...Array.from(files.keys(), (index: number): HTMLButtonElement => {
          const button: HTMLButtonElement = document.createElement('button');
          button.type = 'button';
          button.setAttribute('role', 'tab');
          button.className = 'file-tab';
          button.addEventListener('click', (): void => {
            activeFileIndex = index;
            renderCode();
          });
          return button;
        }),
      );
    }
    dom.fileTabs.querySelectorAll('button[role="tab"]').forEach((button: Element, index: number): void => {
      const file: CodeFile = files[index];
      button.textContent = file.name;
      button.setAttribute('aria-selected', String(index === activeFileIndex));
      button.setAttribute('tabindex', index === activeFileIndex ? '0' : '-1');
    });
  };

  const renderScriptToggle = (): void => {
    dom.scriptToggle.hidden = technology.scriptLanguages.length < 2;
    for (const button of dom.scriptToggle.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-script') === script()));
    }
  };

  const renderCode = (): void => {
    const files: readonly CodeFile[] = technology.files(config, script());
    if (activeFileIndex >= files.length) activeFileIndex = 0;
    renderFileTabs(files);
    renderScriptToggle();
    const file: CodeFile = files[activeFileIndex];
    activeFile = file;

    // The plain text shows at once. The highlighted version replaces it when the grammars are in.
    const pre: HTMLPreElement = document.createElement('pre');
    const code: HTMLElement = document.createElement('code');
    code.textContent = file.code;
    pre.append(code);
    dom.code.replaceChildren(pre);
    const token: number = ++highlightToken;
    highlight(file.code, file.language).then(
      (html: string): void => {
        if (token === highlightToken) dom.code.innerHTML = html;
      },
      (): void => undefined,
    );
  };

  // The way into the technology, ahead of the files: the install command painted like the code, and the docs section it comes from.
  const renderInstall = (): void => {
    const prompt: HTMLSpanElement = document.createElement('span');
    prompt.className = INSTALL_PROMPT_CLASS;
    prompt.setAttribute('aria-hidden', 'true');
    prompt.textContent = INSTALL_PROMPT;
    const words: readonly Node[] = installCommandWords(technology.install.command).flatMap(
      (word: InstallCommandWord, index: number): readonly Node[] => {
        const span: HTMLSpanElement = document.createElement('span');
        span.className = INSTALL_WORD_CLASS;
        span.textContent = word.text;
        span.style.setProperty('--shiki-light', word.light);
        span.style.setProperty('--shiki-dark', word.dark);
        return index === 0 ? [span] : [document.createTextNode(' '), span];
      },
    );
    dom.installCommand.replaceChildren(prompt, ...words);
    dom.installDocs.href = technology.install.docsPath;
  };

  const showPreviewNote = (text: string | null): void => {
    dom.previewNote.hidden = text === null;
    dom.previewNote.textContent = text ?? '';
  };

  // Each technology mounts on a stage of its own inside the preview. The stages stay, which keeps
  // the Angular frame warm across the tabs. One stage is on show at a time.
  const stages = new Map<Technology, HTMLElement>();
  let activeStage: HTMLElement | null = null;

  const stageFor = (id: Technology): HTMLElement => {
    const existing: HTMLElement | undefined = stages.get(id);
    if (existing !== undefined) return existing;
    const stage: HTMLDivElement = document.createElement('div');
    stage.className = 'stage';
    stage.hidden = true;
    dom.preview.append(stage);
    stages.set(id, stage);
    return stage;
  };

  const showStage = (stage: HTMLElement): void => {
    if (activeStage === stage) return;
    stage.hidden = false;
    if (activeStage !== null) activeStage.hidden = true;
    activeStage = stage;
  };

  // The field on show stays until the next one is ready, which keeps a switch from blanking the
  // preview. A field on the same stage leaves first, since the next mount takes the stage over.
  const remount = async (): Promise<void> => {
    const token: number = ++mountToken;
    const stage: HTMLElement = stageFor(technology.id);
    const previous: FieldHandle | null = handle;
    const sameStage: boolean = stage === activeStage;
    const retirePrevious = (): void => {
      if (!sameStage) previous?.destroy();
    };
    handle = null;
    unsubscribe();
    if (sameStage) previous?.destroy();
    showPreviewNote(null);
    try {
      const mounted: FieldHandle = await technology.mount(stage, config);
      retirePrevious();
      if (token !== mountToken) {
        mounted.destroy();
        return;
      }
      handle = mounted;
      unsubscribe = mounted.subscribe(onFieldChange);
      showStage(stage);
      renderReadout();
    } catch (error: unknown) {
      retirePrevious();
      if (token !== mountToken) return;
      showStage(stage);
      renderReadout();
      showPreviewNote(error instanceof Error ? error.message : 'The field could not start.');
    }
  };

  // The region the field resolves to is part of the shown setup. The files and the URL follow the typing.
  const followRegion = (): void => {
    const region = handle?.readout().region ?? null;
    if (region === null || region === config.defaultRegion) return;
    config = { ...config, defaultRegion: region };
    panel?.sync(config);
    writeUrl();
    renderCode();
  };

  function onFieldChange(): void {
    followRegion();
    renderReadout();
  }

  const applyConfig = (next: PlaygroundConfig): void => {
    config = next;
    panel?.sync(config);
    writeUrl();
    renderCode();
    void remount();
  };

  const mountPanel = (): void => {
    panel = renderPanel({
      root: dom.configPanel,
      groups: technology.panel,
      current: (): PlaygroundConfig => config,
      onChange: applyConfig,
    });
    panel.sync(config);
  };

  const switchTechnology = (next: TechnologyModule): void => {
    if (next.id === technology.id) return;
    technology = next;
    config = { ...config, technology: next.id };
    activeFileIndex = 0;
    renderTechnologyTabs();
    mountPanel();
    writeUrl();
    renderCode();
    renderInstall();
    void remount();
  };

  // The technology tabs.
  dom.technologyTabs.replaceChildren(
    ...TECHNOLOGIES.map((candidate: TechnologyModule): HTMLButtonElement => {
      const button: HTMLButtonElement = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'tab');
      button.setAttribute('data-technology', candidate.id);
      button.className = 'technology-tab';
      button.textContent = candidate.label;
      button.addEventListener('click', (): void => switchTechnology(candidate));
      return button;
    }),
  );
  wireTablist(dom.technologyTabs);
  wireTablist(dom.fileTabs);

  for (const button of dom.scriptToggle.querySelectorAll('button')) {
    button.addEventListener('click', (): void => {
      preferredScript = button.getAttribute('data-script') === 'javascript' ? 'javascript' : 'typescript';
      writeUrl();
      renderCode();
    });
  }

  dom.undo.addEventListener('click', (): void => {
    handle?.undo();
    renderReadout();
  });
  dom.redo.addEventListener('click', (): void => {
    handle?.redo();
    renderReadout();
  });
  dom.reset.addEventListener('click', (): void => {
    applyConfig({ ...DEFAULT_CONFIG, technology: technology.id });
  });
  wireCopy(dom.share, (): string => location.href);
  wireCopy(dom.copyCode, (): string => activeFile?.code ?? '');
  wireCopy(dom.copyInstall, (): string => technology.install.command);

  renderTechnologyTabs();
  mountPanel();
  writeUrl();
  renderCode();
  renderInstall();
  void remount();
}

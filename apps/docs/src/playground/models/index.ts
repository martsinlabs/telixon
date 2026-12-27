import type { NumberType, PhoneNumber, PlusPrefixMode, RegionCode } from '@telixon/core';

/** The four technologies with an input controller, one tab each. */
export type Technology = 'core' | 'web-sdk' | 'web-components' | 'angular';

export type FieldMode = 'national' | 'international';

/** The two named orders of a region list. */
export type RegionSort = 'alphabetical' | 'callingCode';

/** The form API an Angular field binds to. */
export type AngularFormApi = 'reactive' | 'template' | 'signal';

/** The language of a generated script file. */
export type ScriptLanguage = 'typescript' | 'javascript';

/** The grammars the code panel highlights with. */
export type CodeLanguage = ScriptLanguage | 'html' | 'css' | 'angular-html' | 'angular-ts';

/**
 * Everything the configuration panels can set. Every technology reads the fields it has an option
 * for and leaves the rest alone, which carries a setup across the tabs.
 */
export interface PlaygroundConfig {
  readonly technology: Technology;
  readonly mode: FieldMode;
  readonly defaultRegion: RegionCode;
  readonly callingCodeInInput: boolean;
  readonly plusPrefix: PlusPrefixMode;
  readonly strict: boolean;
  readonly regionFilter: readonly RegionCode[] | null;
  readonly numberTypeFilter: readonly NumberType[] | null;
  readonly placeholderNumberType: NumberType | null;
  /** The value the field starts with. Empty for none. */
  readonly initialValue: string;
  /** The bound of the undo history. `null` for the default. */
  readonly maxHistorySize: number | null;
  readonly picker: boolean;
  readonly prioritize: readonly RegionCode[];
  readonly sort: RegionSort;
  /** The BCP 47 tag of the region names. Empty for the default. */
  readonly locale: string;
  /** The texts of the picker. Empty for the default. */
  readonly triggerLabel: string;
  readonly searchLabel: string;
  readonly emptyText: string;
  readonly autoFocus: boolean;
  readonly autoPlaceholder: boolean;
  readonly required: boolean;
  readonly disabled: boolean;
  readonly readonly: boolean;
  readonly formApi: AngularFormApi;
}

export type ConfigKey = keyof PlaygroundConfig;

/** One file of the generated setup, shown in the code panel under its name. */
export interface CodeFile {
  readonly name: string;
  readonly language: CodeLanguage;
  readonly code: string;
}

/** What the state panel shows, read from the live field after every change. */
export interface FieldReadout {
  readonly value: string;
  readonly selectionStart: number;
  readonly selectionEnd: number;
  readonly region: RegionCode | null;
  readonly pendingCallingCode: string | null;
  /** The number behind the value, `null` while its calling code is pending. */
  readonly number: PhoneNumber | null;
  /** The value the field hands its form, where the technology has one. */
  readonly formValue?: string | null;
}

/** The live field of a tab, mounted into the preview and queried by the state panel. */
export interface FieldHandle {
  /** Called after every change of the field. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void;
  readout(): FieldReadout;
  canUndo(): boolean;
  canRedo(): boolean;
  undo(): void;
  redo(): void;
  /** Tears the field down and takes its own nodes out of the stage. */
  destroy(): void;
}

export interface PanelOption {
  readonly value: string;
  readonly label: string;
}

interface PanelControlBase {
  readonly id: string;
  readonly label: string;
  /** Whether the control applies under the configuration. An inactive control stays visible and disabled. */
  readonly enabled?: (config: PlaygroundConfig) => boolean;
}

/** One of a few values, rendered as radio buttons. */
export interface ChoiceControl extends PanelControlBase {
  readonly kind: 'choice';
  readonly options: readonly PanelOption[];
  read(config: PlaygroundConfig): string;
  write(config: PlaygroundConfig, value: string): PlaygroundConfig;
}

/** One of many values, rendered as a select. */
export interface SelectControl extends PanelControlBase {
  readonly kind: 'select';
  /** The choices on offer under a configuration. The panel rebuilds the list once the choices change. */
  options(config: PlaygroundConfig): readonly PanelOption[];
  read(config: PlaygroundConfig): string;
  write(config: PlaygroundConfig, value: string): PlaygroundConfig;
}

export interface ToggleControl extends PanelControlBase {
  readonly kind: 'toggle';
  read(config: PlaygroundConfig): boolean;
  write(config: PlaygroundConfig, checked: boolean): PlaygroundConfig;
}

/** Free text, committed on change. `write` parses it and `read` gives the normalized form back. */
export interface TextControl extends PanelControlBase {
  readonly kind: 'text';
  readonly placeholder: string;
  readonly mono: boolean;
  read(config: PlaygroundConfig): string;
  write(config: PlaygroundConfig, raw: string): PlaygroundConfig;
}

/** A grid of checkboxes, one per number type. */
export interface NumberTypesControl extends PanelControlBase {
  readonly kind: 'number-types';
  read(config: PlaygroundConfig): readonly NumberType[] | null;
  write(config: PlaygroundConfig, types: readonly NumberType[] | null): PlaygroundConfig;
}

export type PanelControl = ChoiceControl | SelectControl | ToggleControl | TextControl | NumberTypesControl;

export interface PanelGroup {
  readonly legend: string;
  readonly controls: readonly PanelControl[];
}

/** How a project gets the technology's packages: the command its docs lead with and the install section behind it. */
export interface InstallGuide {
  readonly command: string;
  /** The path of the install section on the docs site, anchor included. */
  readonly docsPath: string;
}

/** One tab with its panel, its generated files, its live field, and the way in. */
export interface TechnologyModule {
  readonly id: Technology;
  readonly label: string;
  readonly install: InstallGuide;
  /** The configuration keys the technology has an option for. The URL carries these alone. */
  readonly keys: readonly ConfigKey[];
  /** The script languages the files come in. Angular is TypeScript only. */
  readonly scriptLanguages: readonly ScriptLanguage[];
  readonly panel: readonly PanelGroup[];
  files(config: PlaygroundConfig, script: ScriptLanguage): readonly CodeFile[];
  /** Mounts the field on the technology's stage, which the mount takes over. The handle comes back once the field is ready to read. */
  mount(stage: HTMLElement, config: PlaygroundConfig): Promise<FieldHandle>;
}

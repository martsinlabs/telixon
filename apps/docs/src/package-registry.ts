// Single source of truth for the package ecosystem shown across the docs UI.
// astro.config.mjs derives sidebar groups from it; PackageSidebar.astro derives the switcher.
// Adding a package here (plus its content folder) is the whole registration step.
//
// Versioning contract: the latest line lives at the package root; an earlier line is a frozen copy
// of its docs in a version subfolder, registered under `archivedLines`. The next major, while it
// ships as a pre-release under the npm tag `next`, has its own tree under `<package>/next`,
// registered as `lines.next`; its release moves the tree to the package root and freezes the
// previous root into a version subfolder. Sidebar groups must not autogenerate from a package
// root, or they would swallow the version subfolders.

/** One sidebar entry: a page slug, or a labeled group of page slugs. */
export type SidebarEntry = string | { readonly label: string; readonly items: readonly string[] };

/** A major line kept beside the latest, as a frozen earlier line or as the pre-release of the next major. */
export interface DocsLine {
  /** The major version the line carries. */
  readonly major: number;
  /** URL base of the line's tree, such as `angular/v21` or `angular/next`. */
  readonly base: string;
  /** The line's sidebar, with slugs under its base. */
  readonly sidebar: readonly SidebarEntry[];
}

/** The major lines of a package, present once another line is kept beside the latest. */
export interface DocsLines {
  /** The major version of the latest line, which lives at the package root. */
  readonly latest: number;
  /** The next major while it ships as a pre-release, with its own docs tree. */
  readonly next?: DocsLine;
  /** Earlier lines, newest first, each with its own docs tree. */
  readonly archived: readonly DocsLine[];
}

export interface DocsPackage {
  /** npm package name; doubles as the sidebar group label, matched exactly by the switcher. */
  readonly name: string;
  /** Display name shown in the package switcher. */
  readonly label: string;
  /** URL base of the package's docs tree. */
  readonly base: string;
  /** The package's sidebar: page slugs or labeled groups of slugs; a single root page when absent. */
  readonly sidebar?: readonly SidebarEntry[];
  /** Official framework mark shown in the switcher. The gem stands in where none is set. */
  readonly logo?: 'angular' | 'web-components';
  /** The package's major lines, set once an earlier line is kept. */
  readonly lines?: DocsLines;
}

// A frozen core line keeps these pages under its base.
function coreLine(major: number): DocsLine {
  const base = `core/v${major}`;
  return {
    major,
    base,
    sidebar: [
      base,
      `${base}/how-it-works`,
      `${base}/load-the-engine`,
      {
        label: 'Guides',
        items: [
          `${base}/guides/validate-a-phone-number`,
          `${base}/guides/build-a-phone-input`,
          `${base}/guides/build-a-region-selector`,
        ],
      },
      {
        label: 'Reference',
        items: [
          `${base}/reference/parse-phone-number`,
          `${base}/reference/phone-number`,
          `${base}/reference/match-phone-numbers`,
          `${base}/reference/validation-error`,
          `${base}/reference/input-controller`,
          `${base}/reference/region-data`,
        ],
      },
    ],
  };
}

// A frozen Web SDK line keeps these pages under its base.
function webSdkLine(major: number): DocsLine {
  const base = `web-sdk/v${major}`;
  return {
    major,
    base,
    sidebar: [
      base,
      {
        label: 'Guides',
        items: [`${base}/guides/phone-field`, `${base}/guides/region-picker`, `${base}/guides/complete-field`],
      },
      {
        label: 'Reference',
        items: [`${base}/phone-input`, `${base}/region-list`, `${base}/region-picker`, `${base}/flags`],
      },
    ],
  };
}

// A frozen Web Components line keeps these pages under its base.
function webComponentsLine(major: number): DocsLine {
  const base = `web-components/v${major}`;
  return {
    major,
    base,
    sidebar: [
      base,
      {
        label: 'Guides',
        items: [
          `${base}/guides/phone-field`,
          `${base}/guides/region-picker`,
          `${base}/guides/frameworks`,
          `${base}/guides/server-rendering`,
        ],
      },
      {
        label: 'Reference',
        items: [`${base}/phone-field`, `${base}/region-picker`, `${base}/flag`, `${base}/define`],
      },
    ],
  };
}

// A frozen Angular line keeps these pages under its base.
function angularLine(major: number): DocsLine {
  const base = `angular/v${major}`;
  return {
    major,
    base,
    sidebar: [
      base,
      {
        label: 'Guides',
        items: [`${base}/guides/phone-field`, `${base}/guides/region-picker`, `${base}/guides/material`],
      },
      {
        label: 'Reference',
        items: [`${base}/phone-input`, `${base}/region-picker`, `${base}/flag`, `${base}/provide-telixon`],
      },
    ],
  };
}

// The pages of the current Angular line, under the package root or under the pre-release base.
function angularSidebar(base: string): readonly SidebarEntry[] {
  return [
    base,
    {
      label: 'Guides',
      items: [
        `${base}/guides/phone-field`,
        `${base}/guides/region-picker`,
        `${base}/guides/signal-forms`,
        `${base}/guides/material`,
      ],
    },
    {
      label: 'Reference',
      items: [
        `${base}/phone-input`,
        `${base}/phone-field`,
        `${base}/region-picker`,
        `${base}/flag`,
        `${base}/provide-telixon`,
      ],
    },
  ];
}

export const PACKAGES: readonly DocsPackage[] = [
  {
    base: 'core',
    name: '@telixon/core',
    label: 'Core',
    lines: { latest: 2, archived: [coreLine(1)] },
    sidebar: [
      'core',
      'core/how-it-works',
      'core/install-regions',
      {
        label: 'Guides',
        items: [
          'core/guides/validate-a-phone-number',
          'core/guides/build-a-phone-input',
          'core/guides/build-a-region-picker',
        ],
      },
      {
        label: 'Reference',
        items: [
          'core/reference/parse-phone-number',
          'core/reference/phone-number',
          'core/reference/match-phone-numbers',
          'core/reference/validation-error',
          'core/reference/input-controller',
          'core/reference/region-data',
        ],
      },
      'core/upgrade',
      'verified',
    ],
  },
  {
    base: 'web-sdk',
    name: '@telixon/web-sdk',
    label: 'Web SDK',
    lines: { latest: 2, archived: [webSdkLine(1)] },
    sidebar: [
      'web-sdk',
      {
        label: 'Guides',
        items: ['web-sdk/guides/phone-field', 'web-sdk/guides/region-picker', 'web-sdk/guides/complete-field'],
      },
      {
        label: 'Reference',
        items: ['web-sdk/phone-input', 'web-sdk/region-list', 'web-sdk/region-picker', 'web-sdk/flags'],
      },
      'web-sdk/upgrade',
    ],
  },
  {
    base: 'web-components',
    name: '@telixon/web-components',
    label: 'Web Components',
    logo: 'web-components',
    lines: { latest: 2, archived: [webComponentsLine(1)] },
    sidebar: [
      'web-components',
      {
        label: 'Guides',
        items: [
          'web-components/guides/phone-field',
          'web-components/guides/region-picker',
          'web-components/guides/frameworks',
          'web-components/guides/server-rendering',
        ],
      },
      {
        label: 'Reference',
        items: [
          'web-components/phone-field',
          'web-components/region-picker',
          'web-components/flag',
          'web-components/define',
        ],
      },
      'web-components/upgrade',
    ],
  },
  {
    base: 'angular',
    name: '@telixon/angular',
    label: 'Angular',
    logo: 'angular',
    lines: {
      latest: 22,
      next: {
        major: 23,
        base: 'angular/next',
        sidebar: [...angularSidebar('angular/next'), 'angular/next/upgrade'],
      },
      archived: [angularLine(21), angularLine(20)],
    },
    sidebar: angularSidebar('angular'),
  },
];

function trimSlashes(path: string): string {
  return path.replace(/^\/+|\/+$/g, '');
}

function startsUnder(slug: string, base: string): boolean {
  return slug === base || slug.startsWith(base + '/');
}

// The package owning a docs URL path, matched on its first path segment, which covers the version
// subfolders as well.
export function packageForPath(path: string): DocsPackage {
  const slug = trimSlashes(path);
  const owner = PACKAGES.find((pkg) => startsUnder(slug, pkg.base));
  return owner ?? PACKAGES[0]!;
}

/** The lines with a docs tree of their own, the pre-release first, then the earlier lines. */
export function linesWithOwnTree(lines: DocsLines): readonly DocsLine[] {
  return lines.next === undefined ? lines.archived : [lines.next, ...lines.archived];
}

/** The line with its own tree a docs URL path sits in, or `null` on the latest line. */
export function lineForPath(lines: DocsLines, path: string): DocsLine | null {
  const slug = trimSlashes(path);
  return linesWithOwnTree(lines).find((line) => startsUnder(slug, line.base)) ?? null;
}

/** The sidebar group label of a line, which astro.config.mjs and PackageSidebar share. */
export function groupLabel(pkg: DocsPackage, line: DocsLine | null): string {
  return line === null ? pkg.name : `${pkg.name}@${line.major}`;
}

/** Every page slug of a sidebar, in order. */
export function sidebarSlugs(sidebar: readonly SidebarEntry[]): readonly string[] {
  return sidebar.flatMap((entry) => (typeof entry === 'string' ? [entry] : entry.items));
}

/**
 * Where a page lives on another line: the same page when that line has it, otherwise the line's
 * root. `currentBase` is the base of the line the path sits in.
 */
export function pathOnLine(path: string, currentBase: string, target: Pick<DocsLine, 'base' | 'sidebar'>): string {
  const slug = trimSlashes(path);
  const tail = slug === currentBase ? '' : slug.slice(currentBase.length + 1);
  const candidate = tail === '' ? target.base : `${target.base}/${tail}`;
  return `/${sidebarSlugs(target.sidebar).includes(candidate) ? candidate : target.base}/`;
}

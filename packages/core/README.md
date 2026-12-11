# @telixon/core

Fast, small, and exact phone number toolkit for JavaScript and TypeScript. Parsing, validation,
formatting, and a headless input controller.

[![conformance](https://img.shields.io/endpoint?url=https://proof.telixon.dev/parity-badge.json)](https://proof.telixon.dev/parity.html)
[![benchmarks](https://img.shields.io/endpoint?url=https://proof.telixon.dev/bench-badge.json)](https://proof.telixon.dev/benchmark.html)
[![initial bundle](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fregistry.npmjs.org%2F%40telixon%2Fcore%2Flatest&query=%24.bundleSize&label=initial%20bundle&color=26997b)](https://www.npmjs.com/package/@telixon/core)
[![downloads](https://img.shields.io/npm/dm/%40telixon%2Fcore?color=26997b&label=downloads)](https://www.npmjs.com/package/@telixon/core)

**[Documentation](https://telixon.dev/core/)** &middot; **[Playground](https://telixon.dev/playground/input/)**

## At a glance

<table>
  <tr><td><b>Parity</b></td><td>100% with Google libphonenumber on every query method, 245 regions and 9 non-geographical calling codes, checked on every push and re-proved weekly over 1.7B inputs. <a href="https://proof.telixon.dev/parity.html">Dashboard</a></td></tr>
  <tr><td><b>Speed</b></td><td>Parsing an order of magnitude faster than Google libphonenumber's JavaScript port, measured in CI. <a href="https://proof.telixon.dev/benchmark.html">Benchmark</a></td></tr>
  <tr><td><b>Size</b></td><td>21 kB brotli, plus the regions you install. US 3.4 kB, GB 1.8 kB, DE 1.4 kB, all 215 calling codes 45 kB</td></tr>
  <tr><td><b>Input</b></td><td>Full input controller with formatting on every keystroke, caret tracking, undo and redo</td></tr>
  <tr><td><b>Runtimes</b></td><td>Node.js, browsers, Deno, Bun, edge. One build, closed TypeScript unions for regions and number types</td></tr>
</table>

## Install

```bash
npm install @telixon/core
```

## Quick start

```ts
import { installRegions, parsePhoneNumber } from '@telixon/core';
import US from '@telixon/core/regions/US';

installRegions(US); // once per process, for the regions the application serves

const number = parsePhoneNumber('+1 (415) 555-0132');

number.isValid(); // true
number.getRegion(); // 'US'
number.getNumberType(); // 'FIXED_LINE_OR_MOBILE'
number.formatE164(); // '+14155550132'
number.formatInternational(); // '+1 415-555-0132'
```

`installAllRegions` from `@telixon/core/all` installs every region at once.
[Install regions](https://telixon.dev/core/install-regions/) covers the lazy chunk and the nine
non-geographical calling codes. The
[input controller](https://telixon.dev/core/reference/input-controller/) formats a field on every
keystroke and handles the caret and the history.

## Support

Questions belong in [Discussions](https://github.com/martsinlabs/telixon/discussions). Bugs and
feature requests belong in [Issues](https://github.com/martsinlabs/telixon/issues). Report a
vulnerability as [SECURITY.md](https://github.com/martsinlabs/telixon/blob/main/SECURITY.md) describes.

## Contributing

Setup, workflow, and the engineering standards are in
[CONTRIBUTING.md](https://github.com/martsinlabs/telixon/blob/main/CONTRIBUTING.md).

## License

[Apache-2.0](./LICENSE) © Martsin Labs

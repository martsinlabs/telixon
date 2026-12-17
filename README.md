<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/docs/src/assets/logo-dark.svg" />
    <img src="apps/docs/src/assets/logo-light.svg" alt="Telixon" width="300" />
  </picture>
</p>

<p align="center">
  Fast, small, and exact phone number toolkit for JavaScript and TypeScript. Parsing, validation,
    formatting, and a headless input controller.
</p>

<p align="center">
  <a href="https://github.com/martsinlabs/telixon/actions/workflows/ci.yml"><img src="https://github.com/martsinlabs/telixon/actions/workflows/ci.yml/badge.svg" alt="ci" /></a>
  <a href="https://proof.telixon.dev/parity.html"><img src="https://img.shields.io/endpoint?url=https://proof.telixon.dev/parity-badge.json" alt="conformance" /></a>
  <a href="https://proof.telixon.dev/benchmark.html"><img src="https://img.shields.io/endpoint?url=https://proof.telixon.dev/bench-badge.json" alt="benchmarks" /></a>
  <a href="https://codspeed.io/martsinlabs/telixon"><img src="https://img.shields.io/endpoint?url=https://codspeed.io/badge.json" alt="CodSpeed" /></a>
</p>

<p align="center">
  <a href="https://telixon.dev"><b>Documentation</b></a>
  &middot;
  <a href="https://telixon.dev/playground/input/"><b>Playground</b></a>
  &middot;
  <a href="https://telixon.dev/core/how-it-works/"><b>How it works</b></a>
</p>

## At a glance

<table>
  <tr><td><b>Parity</b></td><td>100% with Google libphonenumber on every query method, 245 regions and 9 non-geographical calling codes, checked on every push and re-proved weekly over 1.7 billion inputs. <a href="https://proof.telixon.dev/parity.html">Dashboard</a></td></tr>
  <tr><td><b>Speed</b></td><td>Parsing an order of magnitude faster than Google libphonenumber's JavaScript port, measured in CI. <a href="https://proof.telixon.dev/benchmark.html">Benchmark</a></td></tr>
  <tr><td><b>Size</b></td><td>21 kB brotli, plus the regions you install. US 3.4 kB, GB 1.8 kB, DE 1.4 kB, all 215 calling codes 45 kB</td></tr>
  <tr><td><b>Input</b></td><td>Full input controller with formatting on every keystroke, caret tracking, undo and redo</td></tr>
  <tr><td><b>Layers</b></td><td>Headless DOM widgets in @telixon/web-sdk, with @telixon/angular and @telixon/web-components built on them</td></tr>
  <tr><td><b>Runtimes</b></td><td>Node.js, browsers, Deno, Bun, edge. One build, closed TypeScript unions for regions and number types</td></tr>
</table>

## Quick start

```bash
npm install @telixon/core
```

```ts
import { installRegions, parsePhoneNumber } from '@telixon/core';
import US from '@telixon/core/regions/US';

installRegions(US);

const number = parsePhoneNumber('+1 (415) 555-0132');

number.isValid(); // true
number.getRegion(); // 'US'
number.formatE164(); // '+14155550132'
```

## Packages

| Package                                                                                                      | Version                                                                                                                                          | Role                                                      |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| [`@telixon/core`](packages/core/README.md)                                                                   | [![npm](https://img.shields.io/npm/v/%40telixon%2Fcore?color=26997b&label=npm)](https://www.npmjs.com/package/@telixon/core)                     | Parsing, validation, formatting, and the input controller |
| [`@telixon/web-sdk`](packages/web-sdk/README.md)                                                             | [![npm](https://img.shields.io/npm/v/%40telixon%2Fweb-sdk?color=26997b&label=npm)](https://www.npmjs.com/package/@telixon/web-sdk)               | Headless phone-field widgets for a plain `<input>`        |
| [`@telixon/web-components`](packages/web-components/README.md)                                               | [![npm](https://img.shields.io/npm/v/%40telixon%2Fweb-components?color=26997b&label=npm)](https://www.npmjs.com/package/@telixon/web-components) | Custom elements around your own `<input>`                 |
| [`@telixon/angular`](https://github.com/martsinlabs/telixon/blob/angular@v22.0.1/packages/angular/README.md) | [![npm](https://img.shields.io/npm/v/%40telixon%2Fangular?color=26997b&label=npm)](https://www.npmjs.com/package/@telixon/angular)               | Phone field directives and region picker                  |

## Support

Questions belong in [Discussions](https://github.com/martsinlabs/telixon/discussions). Bugs and
feature requests belong in [Issues](https://github.com/martsinlabs/telixon/issues). Report a
vulnerability as [SECURITY.md](SECURITY.md) describes.

## Contributing

Setup, workflow, and the engineering standards are in [CONTRIBUTING.md](CONTRIBUTING.md). The system
design is in [ARCHITECTURE.md](ARCHITECTURE.md), the benchmark methodology in
[bench/README.md](packages/core/bench/README.md).

## License

[Apache-2.0](LICENSE) © Martsin Labs

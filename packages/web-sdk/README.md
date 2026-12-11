# @telixon/web-sdk

Headless phone fields for a plain `<input>`, built on [`@telixon/core`](https://www.npmjs.com/package/@telixon/core). `PhoneInput` drives the input, while `RegionPicker` and `RegionList` run a searchable picker. The flag sprite under `@telixon/web-sdk/flags` shows every region.

[![conformance](https://img.shields.io/endpoint?url=https://proof.telixon.dev/parity-badge.json)](https://proof.telixon.dev/parity.html)
[![benchmarks](https://img.shields.io/endpoint?url=https://proof.telixon.dev/bench-badge.json)](https://proof.telixon.dev/benchmark.html)
[![initial bundle](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fregistry.npmjs.org%2F%40telixon%2Fweb-sdk%2Flatest&query=%24.bundleSize&label=initial%20bundle&color=26997b)](https://www.npmjs.com/package/@telixon/web-sdk)
[![downloads](https://img.shields.io/npm/dm/%40telixon%2Fweb-sdk?color=26997b&label=downloads)](https://www.npmjs.com/package/@telixon/web-sdk)

**[Documentation](https://telixon.dev/web-sdk/)** &middot; **[Playground](https://telixon.dev/playground/input/)**

## At a glance

<table>
  <tr><td><b>Input</b></td><td>Formatting on every keystroke with a stable caret, across mid-string edits, deletions, and paste</td></tr>
  <tr><td><b>History</b></td><td>Undo and redo restore the exact prior value and selection</td></tr>
  <tr><td><b>Headless</b></td><td>You own the markup and the styles, in React, Vue, Angular, Svelte, or vanilla JS</td></tr>
  <tr><td><b>Size</b></td><td>7.5 kB brotli on top of <code>@telixon/core</code></td></tr>
</table>

## Install

```bash
npm install @telixon/core @telixon/web-sdk
```

## Quick start

```ts
import { installAllRegions } from '@telixon/core/all';
import { createPhoneInput } from '@telixon/web-sdk';

installAllRegions(); // once per process

const phone = createPhoneInput({
  mode: 'international',
  input: document.querySelector<HTMLInputElement>('#phone')!,
});

phone.subscribe((state) => {
  // After typing +442071838750:
  // state.value            '44 20 7183 8750'
  // state.region           'GB'
  // state.validationError  null
});
```

The [region picker](https://telixon.dev/web-sdk/region-picker/), the
[region list](https://telixon.dev/web-sdk/region-list/), and the
[flags](https://telixon.dev/web-sdk/flags/) have their own pages.

## Support

Questions belong in [Discussions](https://github.com/martsinlabs/telixon/discussions). Bugs and
feature requests belong in [Issues](https://github.com/martsinlabs/telixon/issues). Report a
vulnerability as [SECURITY.md](https://github.com/martsinlabs/telixon/blob/main/SECURITY.md) describes.

## Contributing

Setup, workflow, and the engineering standards are in
[CONTRIBUTING.md](https://github.com/martsinlabs/telixon/blob/main/CONTRIBUTING.md).

## License

[Apache-2.0](./LICENSE) © Martsin Labs

# @telixon/web-components

Phone fields as custom elements, built on [`@telixon/web-sdk`](https://www.npmjs.com/package/@telixon/web-sdk). The element wraps your own `<input>`. The user sees a formatted number while the form submits it in E.164. The region picker adds the flag and a searchable list of regions.

[![conformance](https://img.shields.io/endpoint?url=https://proof.telixon.dev/parity-badge.json)](https://proof.telixon.dev/parity.html)
[![benchmarks](https://img.shields.io/endpoint?url=https://proof.telixon.dev/bench-badge.json)](https://proof.telixon.dev/benchmark.html)
[![initial bundle](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fregistry.npmjs.org%2F%40telixon%2Fweb-components%2Flatest&query=%24.bundleSize&label=initial%20bundle&color=26997b)](https://www.npmjs.com/package/@telixon/web-components)
[![downloads](https://img.shields.io/npm/dm/%40telixon%2Fweb-components?color=26997b&label=downloads)](https://www.npmjs.com/package/@telixon/web-components)

**[Documentation](https://telixon.dev/web-components/)**

## At a glance

<table>
  <tr><td><b>Elements</b></td><td>Standard custom elements for every current browser and any framework's markup, with typed tags for TypeScript, React 19 JSX, and Vue templates</td></tr>
  <tr><td><b>Input</b></td><td>Your <code>&lt;input&gt;</code> stays in the page, where your styles, labels, and autofill apply</td></tr>
  <tr><td><b>Forms</b></td><td>The form gets E.164. Invalid input blocks submission with a message at the input</td></tr>
  <tr><td><b>Server rendering</b></td><td>The server renders the tags and the client upgrades them, while hydration leaves the picker's shadow root alone</td></tr>
  <tr><td><b>Size</b></td><td>13.5 kB brotli on top of <code>@telixon/core</code> and <code>@telixon/web-sdk</code></td></tr>
</table>

## Install

```bash
npm install @telixon/web-components @telixon/web-sdk @telixon/core
```

```css
/* styles.css */
@import '@telixon/web-components/flags/flags.css';
```

```js
import { installRegions } from '@telixon/core';
import US from '@telixon/core/regions/US';
import { defineTelixonElements } from '@telixon/web-components';

installRegions(US);
defineTelixonElements();
```

## Quick start

```html
<form>
  <telixon-phone-field name="phone" default-region="US" calling-code-in-input="false" required>
    <telixon-region-picker></telixon-region-picker>
    <input type="tel" autocomplete="tel" />
  </telixon-phone-field>

  <button>Save</button>
</form>
```

```js
const field = document.querySelector('telixon-phone-field');
field.addEventListener('telixon-change', (event) => console.log(event.detail.value)); // "+14155550132" after typing 4155550132
field.value = '+14155550132'; // shows 415-555-0132 and fires no telixon-change
```

The form submits `phone` as the number in E.164 while it is valid.
[Install regions](https://telixon.dev/core/install-regions/) covers every region at once and the lazy
chunk. The [documentation](https://telixon.dev/web-components/) lists every attribute, property, event,
state, part, and custom property, with guides for
[frameworks](https://telixon.dev/web-components/guides/frameworks/) and
[server rendering](https://telixon.dev/web-components/guides/server-rendering/).

## Support

Questions belong in [Discussions](https://github.com/martsinlabs/telixon/discussions). Bugs and
feature requests belong in [Issues](https://github.com/martsinlabs/telixon/issues). Report a
vulnerability as [SECURITY.md](https://github.com/martsinlabs/telixon/blob/main/SECURITY.md) describes.

## Contributing

Setup, workflow, and the engineering standards are in
[CONTRIBUTING.md](https://github.com/martsinlabs/telixon/blob/main/CONTRIBUTING.md).

## License

[Apache-2.0](./LICENSE) © Martsin Labs

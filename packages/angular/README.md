# @telixon/angular

Phone fields for Angular, built on [`@telixon/web-sdk`](https://www.npmjs.com/package/@telixon/web-sdk). The directive goes on your own `<input>`. The user sees a formatted number while the form control holds it in E.164. The region picker adds the flag and a searchable list of regions.

[![conformance](https://img.shields.io/endpoint?url=https://proof.telixon.dev/parity-badge.json)](https://proof.telixon.dev/parity.html)
[![benchmarks](https://img.shields.io/endpoint?url=https://proof.telixon.dev/bench-badge.json)](https://proof.telixon.dev/benchmark.html)
[![initial bundle](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fregistry.npmjs.org%2F%40telixon%2Fangular%2Flatest&query=%24.bundleSize&label=initial%20bundle&color=26997b)](https://www.npmjs.com/package/@telixon/angular)
[![downloads](https://img.shields.io/npm/dm/%40telixon%2Fangular?color=26997b&label=downloads)](https://www.npmjs.com/package/@telixon/angular)

**[Documentation](https://telixon.dev/angular/next/)**

## At a glance

<table>
  <tr><td><b>Markup</b></td><td>Your own <code>&lt;input&gt;</code>, your templates for the picker's trigger and rows, one class selector to restyle every part</td></tr>
  <tr><td><b>Forms</b></td><td>Reactive Forms through <code>TelixonPhoneInput</code>, Signal Forms through <code>TelixonPhoneField</code></td></tr>
  <tr><td><b>Size</b></td><td>8.9 kB brotli on top of <code>@telixon/core</code> and <code>@telixon/web-sdk</code></td></tr>
  <tr><td><b>Versions</b></td><td>The major version follows Angular's, while the package's own changes bump the minor and patch versions</td></tr>
</table>

## Install

23.0.0-next.1 is a pre-release under the npm tag `next`. It runs on Angular 22 and becomes 23.0.0
when Angular 23 ships, while the latest stable release, 22.0.1, runs on `@telixon/core` 1.

```bash
ng add @telixon/angular@next
```

`ng add` installs the package with `@telixon/web-sdk` and `@telixon/core`, adds the flags stylesheet
to the application's styles, and registers `provideTelixon`. Pass it the regions the application
serves:

```ts
// app.config.ts
import { type ApplicationConfig } from '@angular/core';
import { provideTelixon } from '@telixon/angular';
import US from '@telixon/core/regions/US';

export const appConfig: ApplicationConfig = {
  providers: [provideTelixon({ regions: [US] })],
};
```

[Install regions](https://telixon.dev/core/install-regions/) covers every region at once and the lazy
chunk. The [documentation](https://telixon.dev/angular/next/) lists the same steps by hand for npm,
pnpm, Yarn, and Bun.

## Quick start

Phone field with a region picker:

```ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TelixonPhoneInput, TelixonRegionPicker } from '@telixon/angular';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, TelixonPhoneInput, TelixonRegionPicker],
  template: `
    <telixon-region-picker [for]="phone" [prioritize]="['US', 'CA', 'GB']" />

    <input
      type="tel"
      autocomplete="tel"
      #phone="telixonPhoneInput"
      [telixonPhoneInput]="{ mode: 'international', defaultRegion: 'US', display: { callingCodeInInput: false } }"
      [formControl]="control"
      [placeholder]="phone.state()?.placeholder ?? ''"
    />
  `,
})
export class Contact {
  readonly control = new FormControl<string | null>(null);
}
```

The form value is the number in E.164 while it is valid and `null` otherwise. Invalid input
reports its fault under `telixonPhone`. On a Signal Form, `TelixonPhoneField` binds the same field
through `[formField]`, as the [guide](https://telixon.dev/angular/guides/signal-forms/) shows.

The same field runs on StackBlitz,
[on its own](https://stackblitz.com/github/martsinlabs/telixon/tree/main/examples/angular/quick-start),
[inside Angular Material](https://stackblitz.com/github/martsinlabs/telixon/tree/main/examples/angular/quick-start-material),
[on a Signal Form](https://stackblitz.com/github/martsinlabs/telixon/tree/main/examples/angular/quick-start-signal-forms),
or
[on a Signal Form inside Angular Material](https://stackblitz.com/github/martsinlabs/telixon/tree/main/examples/angular/quick-start-signal-forms-material).

## Support

Questions belong in [Discussions](https://github.com/martsinlabs/telixon/discussions). Bugs and
feature requests belong in [Issues](https://github.com/martsinlabs/telixon/issues). Report a
vulnerability as [SECURITY.md](https://github.com/martsinlabs/telixon/blob/main/SECURITY.md) describes.

## Contributing

Setup, workflow, and the engineering standards are in
[CONTRIBUTING.md](https://github.com/martsinlabs/telixon/blob/main/CONTRIBUTING.md).

## License

[Apache-2.0](./LICENSE) © Martsin Labs

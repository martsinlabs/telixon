# Changelog

All notable changes to `@telixon/angular` are documented in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The major version follows Angular's, one
line per Angular major, with minor and patch versions for the package's own changes. A pre-release
of the next line ships under the npm tag `next` ahead of its Angular major.

## [Unreleased]

## [23.0.0-next.1] - 2026-12-18

### Added

- `provideTelixon({ regions })` installs the given regions when the application starts, on the
  server and in the browser alike. Each one is the default export of `@telixon/core/regions/<code>`.

### Changed

- `ng add @telixon/angular` adds `provideTelixon()` without options and puts `@telixon/web-sdk` and
  `@telixon/core` in the application's dependencies.
- `TelixonPhoneInput` and `TelixonPhoneField` attach after the first render. Fields whose calling
  code is not installed keep the digits as typed, with the value and the error `null` until the
  region is installed.
- `@telixon/web-sdk` and `@telixon/core` become peer dependencies on their current majors.
  Applications install both next to the package.
- The default message for `INVALID_CALLING_CODE` is "This calling code does not exist.", in the
  form of the other messages. It read "No country uses this calling code." before.

### Removed

- The re-exports of `@telixon/web-sdk`, `@telixon/web-sdk/flags`, and `@telixon/core`. The widgets
  and the flag helpers come from `@telixon/web-sdk`, while `ValidationError`, `installRegions`, and
  the rest of the core API come from `@telixon/core`.
- `TelixonOptions.preloadEngine`. `regions` names what the application installs.
- The `--preload-engine` option of `ng add @telixon/angular`. The schematic takes `--project` alone.

### Fixed

- `TelixonPhoneInput` keeps text typed before hydration when a control with no value binds. The
  widget reads it as an edit and hands the number to the form.

## [22.0.1] - 2026-10-13

### Fixed

- `TelixonPhoneInput` on a Signal Form reports its fault. `[formField]` binds the directive through
  a compatibility path, which validates only when the directive signals a change, and the directive
  signals every change of the error.

## [22.0.0] - 2026-10-03

### Added

- `TelixonPhoneField` puts the phone field into a Signal Form through `[formField]`. The field holds
  the number in E.164 while it is valid and `null` otherwise. An invalid number reaches `errors()`
  as a parse error of kind `telixonPhone` with a message and the fault. `disabled`, `readonly`, and
  `required` follow the schema. A region picker links to it through `[for]`.

### Changed

- The package targets Angular 22. `@angular/core`, `@angular/common`, and `@angular/forms` are
  peer dependencies at `^22.0.0`, and `engines.node` follows Angular 22. The 21 line stays at
  21.0.0.

## [21.0.0] - 2026-09-30

### Changed

- The package targets Angular 21. `@angular/core`, `@angular/common`, and `@angular/forms` are
  peer dependencies at `^21.0.0`. The 20 line stays at 20.0.0.

## [20.0.0] - 2026-09-28

### Added

- `TelixonPhoneInput` turns an `<input>` into a phone field that works as a form control. The form
  value is the number in E.164 while it is valid and `null` otherwise. An invalid number reports its
  fault under `telixonPhone`, while a field with no digits after the calling code leaves emptiness
  to `Validators.required`. The field follows its options when they change. It exposes the web-sdk
  widget as `phone`, its state as `state`, the input as `element`, a `disabled` signal, and
  `focus()`.
- `TelixonRegionPicker` is the region picker of a phone field, a trigger with the flag and a
  searchable list of regions, linked through `[for]`. The field owns the region. The list follows
  the field's filters, takes its names from `LOCALE_ID`, and opens in the top layer where the
  viewport has room. `anchor`, `popupOffset`, and `autoFocus` place the list and decide whether its
  search field takes focus. Its styles sit in the `telixon` cascade layer at zero specificity, where
  one class selector restyles any part, while `telixonRegionOption` and `telixonRegionTrigger`
  templates replace the content of a row and of the trigger.
- `TelixonFlag` renders the flag of a region from the web-sdk sprite sheet, whose stylesheet ships
  as `@telixon/angular/flags/flags.css`. The package re-exports `@telixon/web-sdk/flags`.
- `provideTelixon` adds Telixon's providers to an Angular application. With `preloadEngine: true`
  the engine loads after the first render, in the browser only. A failed load reports to
  `ErrorHandler`.
- The package depends on `@telixon/core` and `@telixon/web-sdk` and re-exports both, which puts
  every widget, function, and type behind one import.
- `ng add @telixon/angular` puts the flags stylesheet in the application's styles and provides
  `provideTelixon` in its root providers, with the engine preload unless `--preload-engine=false`.

[Unreleased]: https://github.com/martsinlabs/telixon/compare/angular@v23.0.0-next.1...HEAD
[23.0.0-next.1]: https://github.com/martsinlabs/telixon/compare/angular@v22.0.1...angular@v23.0.0-next.1
[22.0.1]: https://github.com/martsinlabs/telixon/compare/angular@v22.0.0...angular@v22.0.1
[22.0.0]: https://github.com/martsinlabs/telixon/compare/angular@v21.0.0...angular@v22.0.0
[21.0.0]: https://github.com/martsinlabs/telixon/compare/angular@v20.0.0...angular@v21.0.0
[20.0.0]: https://github.com/martsinlabs/telixon/releases/tag/angular@v20.0.0

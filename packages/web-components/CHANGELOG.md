# Changelog

All notable changes to `@telixon/web-components` are documented in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - 2026-12-15

### Changed

- `<telixon-phone-field>` goes live as soon as it connects and restores the form state then. While
  the calling code of its number is not installed the `pending-calling-code` state is set and the
  input keeps the digits as typed. This state replaces `engine-loading`.
- `<telixon-region-picker>` shows the field's default region as soon as the field connects.
- `@telixon/web-sdk` and `@telixon/core` become peer dependencies on their current majors.
  Applications install both next to the package.
- The default message for `INVALID_CALLING_CODE` is "This calling code does not exist.", in the
  form of the other messages. It read "No country uses this calling code." before.

### Removed

- The re-exports of `@telixon/web-sdk`, `@telixon/web-sdk/flags`, and `@telixon/core`. The widgets
  and the flag helpers come from `@telixon/web-sdk`, while `parsePhoneNumber`, `installRegions`, and
  the rest of the core API come from `@telixon/core`.

### Fixed

- Clicking `<telixon-phone-field>`, or a `<label>` pointing at it, moves focus into the input.
- Properties set on any of the three elements before `defineTelixonElements()` runs now reach their
  setters on upgrade.
- The form now stores the region together with the text. After navigating back, the phone field
  restores both, where it used to show the text under the default region.

## [1.0.0] - 2026-10-20

### Added

- `<telixon-phone-field>`, a form-associated element around the page's own `<input>`.
- `<telixon-region-picker>`, the region picker of a phone field.
- `<telixon-flag>`, the flag of a region.
- `defineTelixonElements`, which registers the three elements.
- A server entry under the `node` export condition, which imports without a DOM.
- `flags/flags.css` with the sprite, which paints `<telixon-flag>` and the flags inside the picker
  through its `flag` part.
- Type entries `@telixon/web-components/react` and `@telixon/web-components/vue`, which type the
  three tags in JSX and in Vue templates.
- Types for the `telixon-change` and `telixon-state` events, which `addEventListener` picks up on
  the element and on any ancestor they bubble to.

[Unreleased]: https://github.com/martsinlabs/telixon/compare/web-components@v2.0.0...HEAD
[2.0.0]: https://github.com/martsinlabs/telixon/compare/web-components@v1.0.0...web-components@v2.0.0
[1.0.0]: https://github.com/martsinlabs/telixon/releases/tag/web-components@v1.0.0

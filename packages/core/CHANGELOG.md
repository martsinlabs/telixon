# Changelog

All notable changes to `@telixon/core` are documented in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.1] - 2026-12-14

### Changed

- The engine dependency moves to `@telixon/engine` 1.0.2.
- The national field shows every typed digit. Digits the format leaves out, such as a national
  prefix or a carrier code, stand in front as typed. `0291234567` in a Belarusian field shows
  `0 29 123-45-67`. The field dropped such digits.

### Fixed

- `getPhoneNumber` of a national field reads the typed digits and names the number
  `parsePhoneNumber` gives them. It read the displayed value, which could drop a prefix.
- The national field strips the national prefix only where the stripped digits still lead to a
  number of the region, as `parsePhoneNumber` does. `80012345` in a Lithuanian field reports
  `+37080012345`. It reported `+3700012345`.
- Backspace and Delete remove the typed digit next to the caret in every position, including the
  `8` of a Belarusian number typed without the `0` of its area code.
- The Argentine field shows the mobile `9` from the first keystroke and keeps the literal `15` of
  the format after a deletion.

## [2.0.0] - 2026-12-11

### Added

- `installRegions`, `isRegionInstalled`, `whenRegionInstalled`, and the `PackedRegion` type. Every
  region has a module at `@telixon/core/regions/<code>`. `installRegions(US)` makes the numbers of
  the United States resolvable, together with every other region under `+1`.
- `@telixon/core/all` with `installAllRegions`, which carries every region inside the bundle, and
  `@telixon/core/all-lazy` with `loadAndInstallAllRegions`, which fetches them as a lazy chunk. Both
  carry the nine non-geographical calling codes as well.
- `@telixon/core/non-geographical` with `installNonGeographicalCallingCodes`, which installs the
  nine non-geographical calling codes, the ones no region owns. They are +800, +808, +870, +878,
  +881, +882, +883, +888, and +979, filed by Google libphonenumber under the region 001. Numbers
  under one of them read in international form, report `null` from `getRegion`, and name the code in
  `getCallingCode`. No region module carries them.
- `isCallingCodeInstalled` and `whenCallingCodeInstalled`, which answer for a calling code what
  `isRegionInstalled` and `whenRegionInstalled` answer for a region. They take the digits without
  the `+`, as `getCallingCode` returns them.
- `CallingCodeNotInstalledError`, thrown by a read of a calling code not installed.
  `parsePhoneNumber` and `matchPhoneNumbers` throw it for a number under this code.
  `getPlaceholders`, `isNationalPrefixOptional`, and `regionSupportsNumberTypes` throw it for a
  region whose code is not installed, as does a controller's `getPhoneNumber` while its field waits
  for one. It carries `callingCode`, the digits without the `+`, and `region`, a region of the code
  or `null` for a non-geographical calling code.
- `pendingCallingCode` on `InputState`, the calling code the controller needs and the application
  has not installed, as digits without the `+`, or `null`. While it is set the value holds the
  digits as typed. The controller resolves them once the code is installed.

### Changed

- The engine metadata moves to google/libphonenumber v9.0.45 (from v9.0.41).
- Digits with no leading `+` and no `defaultRegion` read no calling code and report
  `INVALID_CALLING_CODE`, as Google libphonenumber refuses to parse them.
  `parsePhoneNumber('14155550132')` read `1` as the calling code before.
- `getNationalNumber` and the formats keep at most ten leading zeros of a national number, as
  google/libphonenumber v9.0.45 caps them. The possibility verdict follows the capped length.
- The engine moves to the `@telixon/engine` package, the one dependency of `@telixon/core`. Its
  tables ship one module per calling code, reached through a module per region and read in place,
  with each calling code unpacked the first time a number under it is read. Installing the United
  States adds 3.4 kB brotli of region data on top of the package, where every calling code together
  is 45 kB brotli.
- One build serves every runtime. `@telixon/core` resolves to `dist/index.js` in Node.js, Deno, Bun,
  browsers, and edge runtimes. CDN URLs pointing at `dist/index.browser.js` move to `dist/index.js`.
- In the national input controller, digits accepted only by a region's general pattern now take a
  format too. Among the calling code's formats able to hold a full number of the region, the
  controller picks the first one whose leading-digit pattern the typed digits match. Typing
  `1800123` in an AU field now shows `1800 123`, as Google's formatter groups it, where the field
  showed `1 8001 23` before. Such digits report the calling code's main region when the region
  filter admits it and the field's own region otherwise.
- In the national input controller, a local number groups while it is typed. Among the formats whose
  leading digits the typed digits satisfy, within their length bound, the controller picks the
  first, as Google's formatter picks its template. Typing `0123` in a RU field now shows `012-3`,
  where the field showed `0123` before.
- In the national input controller, a number typed with its national prefix is grouped by the
  formats Google's formatter keeps once it has read the prefix. Such a format writes more than the
  first group alone in its national prefix rule, declares the prefix optional when formatting, or
  carries a carrier-code rule. The formats with a carrier-code rule under +57, +86, +298, +352,
  +423, +506, and +591 now take part, while the three formats of +56 whose rule writes the first
  group alone drop out. Formats without a national prefix rule write the typed prefix directly
  before their first group, as in `02 2123456` for a BO number typed with its prefix. Under +1 the
  space after the prefix stays, as in `1 (650) 253-2222`.
- `formatE164` returns the E.164 string for every number with a calling code, possible or not, as
  Google libphonenumber formats E.164. It returned `null` for a number not yet possible before.
  `formatNational`, `formatInternational`, and `formatRfc3966` keep returning `null` for such a
  number.

### Removed

- `ensureEngineReady`, `ensureEngineReadySync`, `isEngineReady`, `EngineNotReadyError`, and the
  `@telixon/core/sync-init` entry. Regions install synchronously through `installRegions`.
  `loadAndInstallAllRegions` from `@telixon/core/all-lazy` is the asynchronous path.
- The `index.node`, `index.browser`, `index.edge`, and `index.sync-init.node` builds, together with
  the pure-JS inflater, the base64 decoder, and the per-runtime decode strategies behind them.

### Fixed

- `parsePhoneNumber` and `matchPhoneNumbers` read the RFC 3966 `phone-context` and `isub`
  parameters of a `tel:` URI the way Google libphonenumber reads them. As context, a global number
  goes in front of the number and a domain contributes nothing, while the subaddress with everything
  after it is dropped. `tel:2015550123;phone-context=+1` read as a number of Egypt, while
  `tel:+1-201-555-0123;isub=12345` carried the subaddress digits in its national number. Empty or
  malformed contexts read as no number.
- `parsePhoneNumber` and `matchPhoneNumbers` read three or more letters in a viable number as the
  keypad digits under them, as Google libphonenumber reads a vanity number. `+1 800 FLOWERS`
  resolves to `+18003569377`, while a word after a complete number counts as digits and makes the
  number too long. Fewer than three letters stay unread. The input controllers leave letters unread
  while typing and in a pasted number, as Google's formatter leaves them.
- `getCallingCode` returns `null` for digits spelling no calling code, such as `+999 1234`, as
  documented. It returned the digits the walk had read.

## [1.2.1] - 2026-10-21

### Changed

- The engine metadata moves to google/libphonenumber v9.0.41 (from v9.0.38).

### Fixed

- A number completed by a digit-adding national prefix rule, such as a seven-digit Virgin Islands number
  parsed with the area code 340 in front, groups by its typed length in the national input controller, the
  way Google's formatter groups it. The typed digits showed in the mask of the completed number, with the
  first three read as an area code. A full number passes through the same grouping at the local length and
  regroups on the next digit, as in Google's formatter.

## [1.2.0] - 2026-09-28

### Added

- Fullwidth digits and both Arabic-Indic ranges read like ASCII digits, which are the three scripts
  google/libphonenumber maps. A number pasted from a page written in one of them, or typed through
  an input method that sends fullwidth digits, reached the field as no digits at all. With the paste
  reading below, the browser entry grows from 26.68 kB to 27.68 kB brotli.

### Fixed

- `setRegion` on a field that shows the calling code writes that region's code into the field and
  keeps the national digits. It kept the code already there, which left a pick without effect until
  the field was cleared.
- Text carrying a plus, a calling code and a national part enters an input controller as one
  international number, without a written trunk prefix and without an extension. With the calling
  code outside the field the region moves to the number's own. Both controllers read such text as
  loose digits, which left `+44 20 7183 8750` in a US field as `442071838750`.
- A pasted number is found behind a `tel:` scheme, a label, quotes or a text direction mark. A
  fullwidth plus counts as a plus. Only text whose first character was a plus read as a whole
  number.
- `getValidationError` reports `EMPTY` for an input without digits under a default region. It
  reported `TOO_SHORT`, which left `EMPTY` unreachable for a pristine field.
- `setRegion` with a region the engine does not know leaves the field alone. It cleared the field's
  region, which dropped the placeholder and re-read the value of a calling-code-outside field as an
  international number.
- `formatE164` returns `null` for digits behind no calling code, such as `+00123456` under a default
  region. It returned those digits after a plus, which is no E.164 number.

## [1.1.3] - 2026-09-24

### Changed

- The engine metadata moves to google/libphonenumber v9.0.38 (from v9.0.37).
- The engine artifact is rebuilt with a smaller encoding. The four embedded modules shrink from
  163 KB to 113 KB. Verdicts, formats, and validation results are unchanged.

### Fixed

- A national input controller without national digits reports its own region. It reported the
  calling code's primary region, which showed a Canadian field as US and dropped a `setRegion`
  call on an empty field.
- `getValidationError` returns `null` for a valid number whose length is dialed only locally, such
  as Canada's seven-digit `310` numbers. It reported `POSSIBLE_LOCAL_ONLY` while `isValid` was true.
- A selection reported past the stored value is clamped to its bounds before it is kept, keeping
  `currentState` and the history snapshots coherent for coerced degenerate input.

## [1.1.2] - 2026-09-01

### Fixed

- A backspace with no digit before the caret keeps the caret at its position. Both input
  controllers stored the previous edit's selection for that branch, which sent the caret to the
  end of the field when backspacing on a fixed plus.

## [1.1.1] - 2026-08-28

### Fixed

- An insert without digits typed over a selection consumes the selected digits instead of keeping
  them, matching native input behavior.
- An international paste that repeats the calling code the field already shows drops the duplicate
  code when the raw digits cannot resolve.
- `InputState.region` reports `null` once the typed digits can no longer complete a calling code,
  as the contract documents.
- `parsePhoneNumber` and the controller methods coerce non-string runtime input to a string,
  keeping the documented no-throw contract for plain JavaScript callers.

## [1.1.0] - 2026-08-27

### Changed

- Backspace and forward delete treat formatting characters as transparent and consume the nearest
  digit on the edit side in one press.

## [1.0.1] - 2026-08-23

### Changed

- `PhoneNumber` and the input controllers hold their state in native private fields; a runtime
  instance exposes the public methods only.
- `REGION_CODES` and `NUMBER_TYPES` are frozen at runtime.
- The engine metadata moves to google/libphonenumber v9.0.37 (from v9.0.35).

## [1.0.0] - 2026-08-21

### Added

- `parsePhoneNumber` with `defaultRegion` and `strict` options. It never throws on bad input; the
  returned `PhoneNumber` reports why a value is not valid.
- The `PhoneNumber` query surface with fourteen methods (`isValid`, `isValidForRegion`,
  `isPossible`, `isPossibleWithReason`, `getValidationError`, `getNumberType`, `getNationalNumber`,
  `getCallingCode`, `getExtension`, `getRegion`, `formatE164`, `formatNational`, `formatInternational`,
  `formatRfc3966`).
- `ValidationError` as nine typed variants, each carrying the values behind the fault.
- Phone extension capture under the notations Google libphonenumber recognizes (`ext.`, `x`, `#`,
  `int`, comma, tilde, the RFC 3966 `;ext=` parameter). `getExtension` returns the digits as
  typed; `formatNational` and `formatInternational` render them with the territory's preferred
  prefix; `formatRfc3966` carries them as `;ext=`; `formatE164` stays extension-free.
- `createNationalInputController` and `createInternationalInputController`. Every edit takes the
  field's value and selection, and returns the formatted value and the caret to write back, with
  undo, redo, region and number-type filters, and `getPhoneNumber` for queries mid-typing.
- `matchPhoneNumbers`, grading whether two inputs denote the same number with the five
  `PhoneNumberMatch` values of Google libphonenumber's isNumberMatch.
- Region data (`REGION_CODES` with 245 regions, `NUMBER_TYPES`, `getCallingCodeForRegion`,
  `getPlaceholders`, `isNationalPrefixOptional`, `regionSupportsNumberTypes`).
- Explicit engine initialization (`ensureEngineReady`, `isEngineReady`, `EngineNotReadyError`) with
  a synchronous entry (`ensureEngineReadySync` from `@telixon/core/sync-init`), selected per
  runtime through package export conditions for Node.js, browsers, and edge.
- A conformance gate in CI comparing every query method with a Google libphonenumber counterpart
  against Google's source at the pinned metadata commit.

[Unreleased]: https://github.com/martsinlabs/telixon/compare/core@v2.0.1...HEAD
[2.0.1]: https://github.com/martsinlabs/telixon/compare/core@v2.0.0...core@v2.0.1
[2.0.0]: https://github.com/martsinlabs/telixon/compare/core@v1.2.1...core@v2.0.0
[1.2.1]: https://github.com/martsinlabs/telixon/compare/core@v1.2.0...core@v1.2.1
[1.2.0]: https://github.com/martsinlabs/telixon/compare/core@v1.1.3...core@v1.2.0
[1.1.3]: https://github.com/martsinlabs/telixon/compare/core@v1.1.2...core@v1.1.3
[1.1.2]: https://github.com/martsinlabs/telixon/compare/core@v1.1.1...core@v1.1.2
[1.1.1]: https://github.com/martsinlabs/telixon/compare/core@v1.1.0...core@v1.1.1
[1.1.0]: https://github.com/martsinlabs/telixon/compare/core@v1.0.1...core@v1.1.0
[1.0.1]: https://github.com/martsinlabs/telixon/compare/core@v1.0.0...core@v1.0.1
[1.0.0]: https://github.com/martsinlabs/telixon/releases/tag/core@v1.0.0

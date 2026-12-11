# Examples

Each example lives under the package it demonstrates, as `examples/<package>/<topic>`.

- [core/bundle-size](core/bundle-size) measures what `@telixon/core` adds to a consumer's initial
  bundle in a real Vite build, published at
  [proof.telixon.dev/bundle.html](https://proof.telixon.dev/bundle.html).
- [angular/material](angular/material) puts a phone field with a region picker inside an Angular
  Material form field. The docs build it and embed it in
  [Use it with Angular Material](https://telixon.dev/angular/guides/material/).
- [angular/kitchen-sink](angular/kitchen-sink) runs every mode of the Angular field and picker on
  one prerendered page, driven by the Playwright suite in CI across Chromium, Firefox, and WebKit,
  with hydration, keyboard, axe, and autofill checks.
- [web-components/kitchen-sink](web-components/kitchen-sink) runs the phone field with its region
  picker on a static page, a server-rendered React page, and a Vue page, driven by the Playwright
  suite in CI across Chromium, Firefox, and WebKit, with hydration, axe, and autofill checks. The
  docs show its sources.
- [angular/quick-start](angular/quick-start),
  [angular/quick-start-material](angular/quick-start-material),
  [angular/quick-start-signal-forms](angular/quick-start-signal-forms), and
  [angular/quick-start-signal-forms-material](angular/quick-start-signal-forms-material) are the
  smallest Angular applications with a phone field and a region picker, on Reactive Forms and on
  Signal Forms, plain and inside Angular Material. Each installs `@telixon/angular` from npm,
  outside the workspace. The quick-starts workflow builds them weekly. The docs link them on
  StackBlitz.
- [web-components/quick-start](web-components/quick-start),
  [web-components/quick-start-react](web-components/quick-start-react), and
  [web-components/quick-start-vue](web-components/quick-start-vue) are the smallest pages with
  `@telixon/web-components`, on their own, in React 19, and in Vue 3. Each installs the package from
  npm, outside the workspace. The quick-starts workflow builds them weekly. The docs link them on
  StackBlitz.

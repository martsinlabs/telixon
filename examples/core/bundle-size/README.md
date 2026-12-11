# @telixon/core bundle size

This Vite app uses the entire public API of `@telixon/core` and builds it the way a real consumer's
bundler does. It exists to show exactly what the package adds to an application's initial download
and why bundle analyzers report a larger number. The app exercises every export, including the input
controller, which makes the initial figure a ceiling for any real application.

## What it shows

`@telixon/core` ships its engine, Google's libphonenumber metadata compiled into tables, as the
`@telixon/engine` package, one module per calling code, reached through a module per region, plus
one module holding every calling code. This app installs one region statically and fetches the rest
through `loadAndInstallAllRegions` from `@telixon/core/all-lazy`, which a production bundler keeps
in a lazy chunk, splitting the build into:

- the initial chunk, with the entire public API, the engine's directory, and one calling code
- the engine chunk, with every calling code, fetched by `loadAndInstallAllRegions()` after first
  paint, off the critical path

Bundlephobia and the Import Cost editor extension inline every `import()` and report the combined
total, since neither models code-splitting. The number a user downloads on first paint is the
initial chunk. Running this example prints the measured split, published at
[proof.telixon.dev/bundle.html](https://proof.telixon.dev/bundle.html).

`size-limit` is the regression gate, failing CI if the published entry grows past its budget. This
example is the human-readable proof of where the bytes go.

## Run

```bash
pnpm --filter @telixon/core build
pnpm --filter @telixon/example-core-bundle-size build
```

Vite prints the chunk sizes. `pnpm --filter @telixon/example-core-bundle-size report` additionally
writes `report/bundle.html`, the page published on the dashboard.

## How the numbers are measured

`report.ts` reads the emitted chunks from `dist/assets`, classifies each as initial or the engine
chunk, and gzip/brotli-compresses it with `node:zlib`. Every figure comes from the build output.

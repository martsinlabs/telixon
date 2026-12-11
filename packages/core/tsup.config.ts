import { defineConfig } from 'tsup';

// Four entries share one copy of the registry through code splitting; the engine stays a dependency the host bundler resolves.
export default defineConfig({
  entry: {
    index: 'src/index.ts',
    all: 'src/index.all.ts',
    'all-lazy': 'src/index.all-lazy.ts',
    'non-geographical': 'src/index.non-geographical.ts',
  },
  format: ['esm'],
  dts: true,
  clean: true,
  splitting: true,
  sourcemap: false,
  treeshake: true,
  target: 'node18',
  // The one shared chunk holds the registry and takes its name. A second shared chunk would collide on it and fail the build, which keeps every file in dist named on purpose.
  esbuildOptions(options) {
    options.chunkNames = 'registry';
  },
});

import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const ROOT_DIR = resolve(import.meta.dirname, '../..');
const CORE_SRC_DIR = resolve(ROOT_DIR, 'packages/core/src');
const WEB_SDK_SRC_DIR = resolve(ROOT_DIR, 'packages/web-sdk/src');

// The entries of @telixon/core resolve to their sources, as the tsconfig paths do; the engine stays the dependency core resolves on its own.
const CORE_ALIASES = [
  {
    find: '@telixon/core/all-lazy',
    replacement: resolve(CORE_SRC_DIR, 'index.all-lazy.ts'),
  },
  {
    find: '@telixon/core/all',
    replacement: resolve(CORE_SRC_DIR, 'index.all.ts'),
  },
  {
    find: /^@telixon\/core\/(.+)$/,
    replacement: resolve(CORE_SRC_DIR, '$1'),
  },
  {
    find: '@telixon/core',
    replacement: resolve(CORE_SRC_DIR, 'index.ts'),
  },
  {
    find: '@telixon/web-sdk',
    replacement: resolve(WEB_SDK_SRC_DIR, 'index.ts'),
  },
];

export default defineConfig({
  resolve: {
    alias: CORE_ALIASES,
  },
  build: {
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        'phone-input': resolve(import.meta.dirname, 'phone-input.html'),
        'region-list': resolve(import.meta.dirname, 'region-list.html'),
        variations: resolve(import.meta.dirname, 'variations.html'),
        'sync-init': resolve(import.meta.dirname, 'sync-init.html'),
        'async-init': resolve(import.meta.dirname, 'async-init.html'),
      },
    },
  },
});

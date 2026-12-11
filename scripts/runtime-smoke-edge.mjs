#!/usr/bin/env node
// Runtime smoke for the edge build: bundles the smoke worker with the built package and its engine
// dependency, boots it under workerd through Miniflare, and asserts the quick-start behavior
// returned by its fetch handler.

import { Miniflare } from 'miniflare';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'tsup';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const bundleDir = await mkdtemp(join(tmpdir(), 'telixon-edge-smoke-'));

try {
  // workerd resolves no bare specifiers, which the bundle settles ahead of time.
  await build({
    entry: { worker: resolve(repoRoot, 'scripts/runtime-smoke-edge-worker.mjs') },
    outDir: bundleDir,
    format: ['esm'],
    platform: 'neutral',
    target: 'es2022',
    noExternal: [/.*/],
    splitting: false,
    sourcemap: false,
    dts: false,
    clean: false,
    silent: true,
    config: false,
    outExtension: () => ({ js: '.mjs' }),
  });

  const miniflare = new Miniflare({
    modules: true,
    modulesRoot: bundleDir,
    scriptPath: join(bundleDir, 'worker.mjs'),
    compatibilityDate: '2026-01-01',
  });

  try {
    const response = await miniflare.dispatchFetch('http://smoke/');
    const result = await response.json();

    const expected = { valid: true, region: 'US', e164: '+12015550123', nationalE164: '+14155550132' };
    const failures = [];
    for (const [key, value] of Object.entries(expected)) {
      if (result[key] !== value)
        failures.push(`${key}: expected ${JSON.stringify(value)}, got ${JSON.stringify(result[key])}`);
    }
    if (failures.length > 0) {
      console.error('runtime-smoke-edge FAIL:', failures.join('; '));
      process.exit(1);
    }
    console.log('runtime-smoke-edge PASS: index.js under workerd');
  } finally {
    await miniflare.dispose();
  }
} finally {
  await rm(bundleDir, { recursive: true, force: true });
}

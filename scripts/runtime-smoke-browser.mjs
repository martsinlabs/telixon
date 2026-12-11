#!/usr/bin/env node
// Runtime smoke in a browser: serves packages/core/dist and the engine package over HTTP, loads the
// package entry as a module in headless Chromium, and asserts the quick-start behavior end to end,
// one region installed from its module, the non-geographical calling codes from their entry, and the
// rest through the lazy chunk.

import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distRoot = resolve(repoRoot, 'packages/core/dist');
// The engine the built package resolves, served under /engine/ and reached through the page's import map.
const engineRoot = resolve(repoRoot, 'packages/core/node_modules/@telixon/engine');
const ENGINE_URL_PREFIX = '/engine/';

const PAGE = `<!doctype html>
<script type="importmap">
  { "imports": { "@telixon/engine": "/engine/index.js", "@telixon/engine/": "/engine/" } }
</script>
<script type="module">
  import { installRegions, parsePhoneNumber } from '/index.js';
  import { loadAndInstallAllRegions } from '/all-lazy.js';
  import { installNonGeographicalCallingCodes } from '/non-geographical.js';
  import US from '/regions/US.js';
  window.__smoke = (async () => {
    installRegions(US);
    const international = parsePhoneNumber('+12015550123');
    const national = parsePhoneNumber('(415) 555-0132', { defaultRegion: 'US' });
    installNonGeographicalCallingCodes();
    const nonGeographical = parsePhoneNumber('+80012345678');
    await loadAndInstallAllRegions();
    const lazy = parsePhoneNumber('+442071838750');
    return {
      valid: international.isValid(),
      region: international.getRegion(),
      e164: international.formatE164(),
      nationalE164: national.formatE164(),
      nonGeographicalRegion: nonGeographical.getRegion(),
      nonGeographicalE164: nonGeographical.formatE164(),
      lazyE164: lazy.formatE164(),
    };
  })();
</script>`;

const CONTENT_TYPES = { '.js': 'text/javascript; charset=utf-8', '.json': 'application/json' };

// Containment check: the resolved path must stay inside its root, whatever the URL says.
function resolveServedFile(urlPath) {
  const underEngine = urlPath.startsWith(ENGINE_URL_PREFIX);
  const root = underEngine ? engineRoot : distRoot;
  const filePath = resolve(root, '.' + (underEngine ? urlPath.slice(ENGINE_URL_PREFIX.length - 1) : urlPath));
  return filePath.startsWith(root + sep) ? filePath : null;
}

const server = createServer(async (request, response) => {
  if (request.url === '/' || request.url === '/index.html') {
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end(PAGE);
    return;
  }
  const filePath = resolveServedFile(normalize(new URL(request.url, 'http://smoke').pathname));
  if (filePath === null) {
    response.writeHead(404);
    response.end();
    return;
  }
  try {
    const body = await readFile(filePath);
    response.writeHead(200, { 'content-type': CONTENT_TYPES[extname(filePath)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end();
  }
});

await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const { port } = server.address();

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const failures = [];
  page.on('pageerror', (error) => failures.push(String(error)));
  await page.goto(`http://127.0.0.1:${port}/`);
  // Runs inside Chromium where window exists; eslint checks this file with the node globals.
  // eslint-disable-next-line no-undef
  const result = await page.evaluate(() => window.__smoke);

  const expected = {
    valid: true,
    region: 'US',
    e164: '+12015550123',
    nationalE164: '+14155550132',
    nonGeographicalRegion: null,
    nonGeographicalE164: '+80012345678',
    lazyE164: '+442071838750',
  };
  for (const [key, value] of Object.entries(expected)) {
    if (result[key] !== value)
      failures.push(`${key}: expected ${JSON.stringify(value)}, got ${JSON.stringify(result[key])}`);
  }
  if (failures.length > 0) {
    console.error('runtime-smoke-browser FAIL:', failures.join('; '));
    process.exit(1);
  }
  console.log('runtime-smoke-browser PASS: index.js in Chromium');
} finally {
  await browser.close();
  server.close();
}

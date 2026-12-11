#!/usr/bin/env node
// Runtime smoke for the built package: imports the entry given as argv[2] (the package entry by
// default), installs one region, the non-geographical calling codes, then every region, and asserts
// the quick-start behavior. The
// script needs the built package and its one dependency, the engine, and nothing of the dev
// toolchain; the same file runs under Node, Deno, and Bun in the CI runtime matrix.

import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const entryPath = resolve(repoRoot, process.argv[2] ?? 'packages/core/dist/index.js');
const distDir = dirname(entryPath);

const { installRegions, isRegionInstalled, parsePhoneNumber, CallingCodeNotInstalledError } = await import(
  pathToFileURL(entryPath).href
);
const { default: US } = await import(pathToFileURL(resolve(distDir, 'regions/US.js')).href);
const { installNonGeographicalCallingCodes } = await import(
  pathToFileURL(resolve(distDir, 'non-geographical.js')).href
);
const { installAllRegions } = await import(pathToFileURL(resolve(distDir, 'all.js')).href);

function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    console.error(`runtime-smoke FAIL: ${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    process.exit(1);
  }
}

installRegions(US);
assertEqual(isRegionInstalled('US'), true, 'US installed');
assertEqual(isRegionInstalled('GB'), false, 'GB not installed yet');

let regionError = null;
try {
  parsePhoneNumber('+442071838750');
} catch (error) {
  regionError = error;
}
assertEqual(regionError instanceof CallingCodeNotInstalledError, true, 'a calling code not installed throws');

const international = parsePhoneNumber('+12015550123');
assertEqual(international.isValid(), true, 'international isValid');
assertEqual(international.getRegion(), 'US', 'international getRegion');
assertEqual(international.formatE164(), '+12015550123', 'international formatE164');
assertEqual(international.formatInternational(), '+1 201-555-0123', 'international formatInternational');

const national = parsePhoneNumber('(415) 555-0132', { defaultRegion: 'US' });
assertEqual(national.isValid(), true, 'national isValid');
assertEqual(national.formatE164(), '+14155550132', 'national formatE164');

const invalid = parsePhoneNumber('+1201555', { defaultRegion: 'US' });
assertEqual(invalid.isValid(), false, 'short number isValid');

const withExtension = parsePhoneNumber('+1 201-555-0123 ext. 7');
assertEqual(withExtension.getExtension(), '7', 'extension capture');

let nonGeographicalError = null;
try {
  parsePhoneNumber('+80012345678');
} catch (error) {
  nonGeographicalError = error;
}
assertEqual(
  nonGeographicalError instanceof CallingCodeNotInstalledError,
  true,
  'a non-geographical calling code not installed throws',
);

installNonGeographicalCallingCodes();
const nonGeographical = parsePhoneNumber('+80012345678');
assertEqual(nonGeographical.isValid(), true, 'non-geographical isValid');
assertEqual(nonGeographical.getRegion(), null, 'non-geographical getRegion');
assertEqual(nonGeographical.formatInternational(), '+800 1234 5678', 'non-geographical formatInternational');

installAllRegions();
assertEqual(isRegionInstalled('GB'), true, 'GB installed');
assertEqual(parsePhoneNumber('+442071838750').formatInternational(), '+44 20 7183 8750', 'GB formatInternational');

console.log(`runtime-smoke PASS: ${entryPath}`);

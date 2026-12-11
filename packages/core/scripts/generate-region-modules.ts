import {
  getRegionCallingCode,
  getRegionCode,
  getRegionCount,
  Metadata,
  NON_GEOGRAPHICAL_REGION_CODE,
  unpackMetadata,
} from '@telixon/engine';
import directory from '@telixon/engine/data/directory.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Writes dist/regions/<XX>.js and .d.ts, one alias per region over the engine's region module, so an application imports regions from core only. Runs after tsup.
const OUTPUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'regions');

const metadata: Metadata = unpackMetadata(directory);
const regionCount: number = getRegionCount(metadata);

const regionsByCallingCode = new Map<number, string[]>();
for (let regionIndex = 0; regionIndex < regionCount; regionIndex++) {
  const regionCode: string = getRegionCode(metadata, regionIndex);
  // The rows Google names 001 belong to the non-geographical entry, which has no region module.
  if (regionCode === NON_GEOGRAPHICAL_REGION_CODE) continue;
  const callingCode: number = getRegionCallingCode(metadata, regionIndex);
  const regions: string[] = regionsByCallingCode.get(callingCode) ?? [];
  regions.push(regionCode);
  regionsByCallingCode.set(callingCode, regions);
}

function describe(regionCode: string, callingCode: number, siblings: readonly string[]): string {
  const others: string[] = siblings.filter((code) => code !== regionCode);
  const together: string = others.length === 0 ? '' : ` Loads together with: ${others.join(', ')}.`;
  return `/** Region ${regionCode}, calling code ${callingCode}.${together} */`;
}

mkdirSync(OUTPUT_DIR, { recursive: true });
for (const [callingCode, regions] of regionsByCallingCode) {
  for (const regionCode of regions) {
    writeFileSync(
      join(OUTPUT_DIR, `${regionCode}.js`),
      `export { default } from '@telixon/engine/data/regions/${regionCode}.js';\n`,
    );
    writeFileSync(
      join(OUTPUT_DIR, `${regionCode}.d.ts`),
      [
        "import type { PackedRegion } from '../index';",
        '',
        describe(regionCode, callingCode, regions),
        'declare const region: PackedRegion;',
        '',
        'export default region;',
        '',
      ].join('\n'),
    );
  }
}

// Regenerates the measured entry sizes the Verified page renders, so the table can never go stale.
// The engine figure is not duplicated here; the bundle-size example measures it from a real build
// and publishes it at proof.telixon.dev/bundle.html.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = join(repoRoot, 'apps/docs/src/generated/size.json');

// size-limit prints kilobytes as bytes over 1000; the page mirrors its convention.
const kilobytes = (bytes) => (bytes / 1000).toFixed(2);

try {
  const measured = JSON.parse(
    execSync('pnpm exec size-limit --json', { cwd: repoRoot, stdio: ['ignore', 'pipe', 'ignore'] }).toString(),
  );
  const budgets = JSON.parse(readFileSync(join(repoRoot, '.size-limit.json'), 'utf8'));
  const budgetByName = Object.fromEntries(budgets.map((entry) => [entry.name, entry.limit]));

  const entries = measured.map((entry) => ({
    artifact: entry.name,
    measured: `${kilobytes(entry.size)} kB brotli`,
    budget: budgetByName[entry.name],
  }));

  const size = {
    core: entries.find((entry) => entry.artifact === '@telixon/core'),
    webSdk: entries.find((entry) => entry.artifact === '@telixon/web-sdk'),
    angular: entries.find((entry) => entry.artifact === '@telixon/angular'),
    webComponents: entries.find((entry) => entry.artifact === '@telixon/web-components'),
  };

  writeFileSync(outputPath, JSON.stringify(size, null, 2) + '\n');
  console.log(
    `size.json regenerated: ${size.core.measured}, ${size.webSdk.measured}, ${size.angular.measured}, ${size.webComponents.measured}`,
  );
} catch (error) {
  if (existsSync(outputPath)) {
    console.warn(`size.json regeneration failed, keeping the committed figures: ${error.message}`);
  } else {
    throw error;
  }
}

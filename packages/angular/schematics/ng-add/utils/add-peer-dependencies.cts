import { chain, type Rule } from '@angular-devkit/schematics';
import { addDependency, ExistingBehavior } from '@schematics/angular/utility';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TELIXON_SCOPE } from '../constants.cjs';

type Manifest = { peerDependencies?: Record<string, string> };

// The compiled schematic sits at <package>/schematics/ng-add/utils, three directories under the published manifest.
const MANIFEST_PATH: string = join(__dirname, '..', '..', '..', 'package.json');

/** The `@telixon` packages this package declares as peers, with their ranges, read from its own published manifest. */
function telixonPeers(): [string, string][] {
  const manifest: Manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) as Manifest;
  const peers: [string, string][] = Object.entries(manifest.peerDependencies ?? {}).filter(([name]): boolean =>
    name.startsWith(TELIXON_SCOPE),
  );
  if (peers.length === 0) throw new Error(`${MANIFEST_PATH} declares no ${TELIXON_SCOPE} peer dependency.`);
  return peers;
}

/** Adds the `@telixon` peers to the application's dependencies at their ranges and schedules one install. Existing entries stay as they are. */
export function addPeerDependencies(): Rule {
  return chain(
    telixonPeers().map(([name, range]): Rule => addDependency(name, range, { existing: ExistingBehavior.Skip })),
  );
}

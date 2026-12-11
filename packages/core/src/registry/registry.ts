import {
  Formats,
  getCallingCodeCount,
  getPlaceholders,
  installAllCallingCodes,
  installCallingCodes,
  isCallingCodeInstalled,
  Metadata,
  PackedAllCallingCodes,
  PackedCallingCode,
  Prefix,
  RegionCode,
  Segment,
  unpackFormats,
  unpackMetadata,
  unpackPrefix,
  unpackSegment,
} from '@telixon/engine';
import packedDirectory from '@telixon/engine/data/directory.js';
import { version } from '../../package.json';
import { MetadataPlaceholders, Registry } from './models';
import { REGION_CODE_BY_INDEX } from './region-code-by-index';

interface PendingInstall {
  readonly promise: Promise<void>;
  readonly resolve: () => void;
}

function createPendingInstall(): PendingInstall {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

// Opens the directory on construction; segments and formats unpack on first use, after their calling code is installed.
class DefaultRegistry extends Registry {
  private currentMetadata: Metadata = unpackMetadata(packedDirectory);

  private installed = false;

  private readonly segments: (Segment | undefined)[];
  private readonly formats: (Formats | undefined)[];

  // Waiters per calling-code index, settled after the install that brings the code.
  private readonly pendingInstalls = new Map<number, PendingInstall>();

  readonly prefix: Prefix = unpackPrefix(packedDirectory);
  readonly regionIds: readonly (RegionCode | null)[] = REGION_CODE_BY_INDEX;
  readonly placeholders: MetadataPlaceholders;

  constructor() {
    super();
    const metadata: Metadata = this.currentMetadata;
    const callingCodeCount: number = getCallingCodeCount(metadata);
    this.segments = new Array<Segment | undefined>(callingCodeCount);
    this.formats = new Array<Formats | undefined>(callingCodeCount);

    const [digitPlaceholder, ignoredDigitPlaceholder, nationalPrefixPlaceholder] = getPlaceholders(metadata);
    this.placeholders = { digitPlaceholder, ignoredDigitPlaceholder, nationalPrefixPlaceholder };
  }

  get metadata(): Metadata {
    return this.currentMetadata;
  }

  get anyCallingCodeInstalled(): boolean {
    return this.installed;
  }

  installCallingCodes(packedCallingCodes: readonly PackedCallingCode[]): void {
    this.replaceMetadata(installCallingCodes(this.currentMetadata, packedCallingCodes));
  }

  installAllCallingCodes(packedAllCallingCodes: PackedAllCallingCodes): void {
    this.replaceMetadata(installAllCallingCodes(this.currentMetadata, packedAllCallingCodes));
  }

  isCallingCodeInstalled(callingCodeIndex: number): boolean {
    return isCallingCodeInstalled(this.currentMetadata, callingCodeIndex);
  }

  whenCallingCodeInstalled(callingCodeIndex: number): Promise<void> {
    if (this.isCallingCodeInstalled(callingCodeIndex)) return Promise.resolve();
    let pending: PendingInstall | undefined = this.pendingInstalls.get(callingCodeIndex);
    if (pending === undefined) {
      pending = createPendingInstall();
      this.pendingInstalls.set(callingCodeIndex, pending);
    }
    return pending.promise;
  }

  segmentOf(callingCodeIndex: number): Segment {
    let segment: Segment | undefined = this.segments[callingCodeIndex];
    if (segment === undefined) {
      segment = unpackSegment(this.currentMetadata, callingCodeIndex);
      this.segments[callingCodeIndex] = segment;
    }
    return segment;
  }

  formatsOf(callingCodeIndex: number): Formats {
    let formats: Formats | undefined = this.formats[callingCodeIndex];
    if (formats === undefined) {
      formats = unpackFormats(this.currentMetadata, callingCodeIndex);
      this.formats[callingCodeIndex] = formats;
    }
    return formats;
  }

  // The engine returns the given metadata itself when nothing new was installed, which spares the waiters a scan.
  private replaceMetadata(next: Metadata): void {
    if (next === this.currentMetadata) return;
    this.currentMetadata = next;
    this.installed = true;
    for (const [callingCodeIndex, pending] of this.pendingInstalls) {
      if (!isCallingCodeInstalled(next, callingCodeIndex)) continue;
      this.pendingInstalls.delete(callingCodeIndex);
      pending.resolve();
    }
  }
}

// One engine per process. The registry lives on globalThis (Symbol.for), which makes duplicate copies of this module (multiple bundles, federated chunks) share one instance and one set of installed regions. The key carries the package version, so copies of different library versions never read each other's state. The module-local cache keeps the hot path a single read.
const REGISTRY_KEY = Symbol.for(`telixon.core.registry.${version}`);
let cachedRegistry: Registry | undefined;

export function getRegistry(): Registry {
  if (cachedRegistry) return cachedRegistry;

  const store = globalThis as unknown as Record<symbol, Registry | undefined>;
  cachedRegistry = store[REGISTRY_KEY] ?? new DefaultRegistry();
  store[REGISTRY_KEY] = cachedRegistry;
  return cachedRegistry;
}

// @internal Test and bench hook: drop the process-wide registry so the next getRegistry()
// rebuilds it with nothing installed.
export function __resetRegistry(): void {
  cachedRegistry = undefined;
  (globalThis as unknown as Record<symbol, Registry | undefined>)[REGISTRY_KEY] = undefined;
}

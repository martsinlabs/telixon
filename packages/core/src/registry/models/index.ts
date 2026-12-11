import {
  Formats,
  Metadata,
  PackedAllCallingCodes,
  PackedCallingCode,
  Prefix,
  RegionCode,
  Segment,
} from '@telixon/engine';

// The three formatter placeholders, read once from the directory (FormattingContext inputs).
export interface MetadataPlaceholders {
  readonly digitPlaceholder: string;
  readonly ignoredDigitPlaceholder: string;
  readonly nationalPrefixPlaceholder: string;
}

// The engine as one process holds it: the directory opened once, calling codes installed as the application hands them in. The registry speaks calling codes; the region words stop at the public functions.
export abstract class Registry {
  // The metadata as it stands: every install replaces it, so read it fresh instead of keeping a copy.
  abstract get metadata(): Metadata;
  // The prefix: the states spelling calling codes. A digit walk starts at its root and crosses into a calling code's segment once the code is complete.
  abstract readonly prefix: Prefix;

  // The region code at every engine region index, null at the rows of the non-geographical calling codes, which the core reports with no region.
  abstract readonly regionIds: readonly (RegionCode | null)[];
  abstract readonly placeholders: MetadataPlaceholders;

  // Installs the given calling codes; a code already installed changes nothing.
  abstract installCallingCodes(packedCallingCodes: readonly PackedCallingCode[]): void;

  // Installs every calling code from the all-calling-codes module.
  abstract installAllCallingCodes(packedAllCallingCodes: PackedAllCallingCodes): void;

  abstract isCallingCodeInstalled(callingCodeIndex: number): boolean;

  // Whether any install happened yet; the not-installed error names the whole-engine fix when none did.
  abstract get anyCallingCodeInstalled(): boolean;

  // Resolves once the calling code is installed, at once when it already is.
  abstract whenCallingCodeInstalled(callingCodeIndex: number): Promise<void>;

  // The segment of one installed calling code, unpacked on first use and kept for the life of the registry.
  abstract segmentOf(callingCodeIndex: number): Segment;

  // The formats of one installed calling code, unpacked on first use and kept for the life of the registry.
  abstract formatsOf(callingCodeIndex: number): Formats;
}

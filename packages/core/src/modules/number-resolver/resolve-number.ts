import { BinaryFilter, NumberTypeFilter } from '@telixon/core/models';
import { getRegistry } from '@telixon/core/registry';
import { DIGIT_CHARS, digitValue, FIRST_MAPPED_SCRIPT } from '@telixon/core/utils/digit-value';
import { requireRegion } from '@telixon/core/utils/require-region';
import { getCallingCodeDigits, getRegionCallingCodeIndex, getRegionNationalPrefix, Segment } from '@telixon/engine';
import { applyLeadingCallingCodeStrip } from './apply-leading-calling-code-strip';
import { applyNationalPrefixStrip } from './apply-national-prefix-strip';
import { NumberResolverSnapshot } from './models';
import { NumberResolver } from './number-resolver';
import { resolvePrimaryRegionIndex } from './utils/resolve-primary-region-index';
import { stripIddPrefix } from './utils/strip-idd-prefix';

// The single parse pipeline shared by parsePhoneNumber and the input controllers. Walks the raw input
// (non-digits ignored) and strips IDD prefix, redundant leading calling code, and national prefix, so
// every caller resolves a number identically. A seeded calling code walks the input literally instead.

let cachedResolver: NumberResolver | null = null;

function collectDigits(input: string): string {
  let digits = '';
  for (let index = 0; index < input.length; index++) {
    const charCode: number = input.charCodeAt(index);
    // ASCII answers inline; only a character above the Latin blocks reaches the script reader.
    if (charCode >= 0x30 && charCode <= 0x39) {
      digits += input[index];
      continue;
    }
    if (charCode < FIRST_MAPPED_SCRIPT) continue;
    const value: number = digitValue(charCode);
    if (value !== -1) digits += DIGIT_CHARS[value];
  }
  return digits;
}

interface CollectedDigits {
  readonly digits: string;
  readonly extensionSuspect: boolean;
}

// collectDigits with suspect detection fused into the same pass: a character beyond digits, '+',
// common format punctuation, and whitespace controls means parsePhoneNumber must run the ported
// extension machinery. The digit branch pays nothing; walkInputDetectingExtensionSuspect inlines the same checks.
function collectDigitsDetectingExtensionSuspect(input: string): CollectedDigits {
  let digits = '';
  let extensionSuspect = false;
  for (let index = 0; index < input.length; index++) {
    const charCode: number = input.charCodeAt(index);
    if (charCode >= 0x30 && charCode <= 0x39) {
      digits += input[index];
      continue;
    }
    if (charCode >= FIRST_MAPPED_SCRIPT) {
      const value: number = digitValue(charCode);
      if (value !== -1) {
        digits += DIGIT_CHARS[value];
        continue;
      }
    }
    if (extensionSuspect) continue;
    if (
      charCode === 0x20 ||
      charCode === 0x2b ||
      charCode === 0x2d ||
      charCode === 0x28 ||
      charCode === 0x29 ||
      charCode === 0x2e ||
      charCode === 0x2f ||
      charCode === 0x2a ||
      charCode === 0x3a ||
      (charCode >= 0x09 && charCode <= 0x0d)
    ) {
      continue;
    }
    extensionSuspect = true;
  }
  return { digits, extensionSuspect };
}

function walkInput(resolver: NumberResolver, input: string): void {
  for (let index = 0; index < input.length; index++) {
    const charCode: number = input.charCodeAt(index);
    if (charCode >= 0x30 && charCode <= 0x39) {
      resolver.advance(charCode - 48);
      continue;
    }
    if (charCode < FIRST_MAPPED_SCRIPT) continue;
    const value: number = digitValue(charCode);
    if (value !== -1) resolver.advance(value);
  }
}

// walkInput with suspect detection fused into the same pass; the digit branch pays nothing and
// the checks stay inline so the advance call keeps its inlining.
// Only parsePhoneNumber's first raw read takes this variant.
function walkInputDetectingExtensionSuspect(resolver: NumberResolver, input: string): boolean {
  let extensionSuspect = false;
  for (let index = 0; index < input.length; index++) {
    const charCode: number = input.charCodeAt(index);
    if (charCode >= 0x30 && charCode <= 0x39) {
      resolver.advance(charCode - 48);
      continue;
    }
    if (charCode >= FIRST_MAPPED_SCRIPT) {
      const value: number = digitValue(charCode);
      if (value !== -1) {
        resolver.advance(value);
        continue;
      }
    }
    if (extensionSuspect) continue;
    if (
      charCode === 0x20 ||
      charCode === 0x2b ||
      charCode === 0x2d ||
      charCode === 0x28 ||
      charCode === 0x29 ||
      charCode === 0x2e ||
      charCode === 0x2f ||
      charCode === 0x2a ||
      charCode === 0x3a ||
      (charCode >= 0x09 && charCode <= 0x0d)
    ) {
      continue;
    }
    extensionSuspect = true;
  }
  return extensionSuspect;
}

export interface ResolveNumberInput {
  // Raw string; whitespace, '+', and formatting characters are ignored.
  readonly input: string;
  // International input (had a leading '+', or an international controller); national otherwise. National input with no default region spells no calling code.
  readonly hasLeadingPlus: boolean;
  // Index of a calling code held outside the field, or -1: the input is the international significant number, walked literally with no parse leniency.
  readonly seedCallingCodeIndex: number;
  readonly defaultRegionIndex: number;
  readonly regionFilter: BinaryFilter | null;
  readonly numberTypeFilter: NumberTypeFilter | null;
  readonly strict: boolean;
  // parsePhoneNumber only: detect extension-suspect characters during the first raw read.
  readonly detectExtensionSuspect?: boolean;
}

export interface ResolvedNumberState {
  readonly snapshot: NumberResolverSnapshot;
  readonly nationalPrefixPresent: boolean;
  // National-mode input (no leading '+', resolved against the default region); national-prefix checks apply only then.
  readonly readAsNational: boolean;
  // The seeded literal read above; the national-prefix-present check applies only then.
  readonly callingCodeSeeded: boolean;
  // Set only under `detectExtensionSuspect`: the raw input carries a character the extension machinery must inspect.
  readonly extensionSuspect: boolean;
}

// A query must not read past a calling code whose segment is not installed: it throws, naming the code's main region.
function requireWalkedCallingCode(resolver: NumberResolver): void {
  if (resolver.pendingCallingCodeIndex !== -1) requireRegion(resolvePrimaryRegionIndex(resolver.callingCodeState, -1));
}

// A walk that never entered the prefix, with no digit or a dead first one, answers the possibility checks from the default region's lengths, which needs its calling code installed.
function requireDefaultRegionForLengths(resolver: NumberResolver, defaultRegionIndex: number): void {
  if (resolver.callingCodeState === -1) requireRegion(defaultRegionIndex);
}

export function resolveNumber(params: ResolveNumberInput): ResolvedNumberState {
  const {
    input,
    hasLeadingPlus,
    seedCallingCodeIndex,
    defaultRegionIndex,
    regionFilter,
    numberTypeFilter,
    strict,
    detectExtensionSuspect = false,
  } = params;
  const registry = getRegistry();

  // The cached resolver answers for the registry it was built on. A test's __resetRegistry() replaces the registry, which retires it.
  const resolver: NumberResolver =
    cachedResolver !== null && cachedResolver.registry === registry
      ? cachedResolver
      : (cachedResolver = new NumberResolver());
  resolver.setRegionFilter(regionFilter);
  resolver.setNumberTypeFilter(numberTypeFilter);
  resolver.setStrict(strict);

  // Suspect detection rides the first read over the raw string; every later walk is over digits.
  let extensionSuspect = false;
  let rawReadDone = false;

  if (seedCallingCodeIndex !== -1) {
    resolver.setCallingCodeIndex(seedCallingCodeIndex);
    walkInput(resolver, input);
    requireWalkedCallingCode(resolver);
    return {
      snapshot: resolver.snapshot,
      nationalPrefixPresent: false,
      readAsNational: false,
      callingCodeSeeded: true,
      extensionSuspect: false,
    };
  }

  // Digits with no leading '+' and no default region spell no calling code, which libphonenumber refuses to parse. The walk reads them as national digits under no code, which a query answers with INVALID_CALLING_CODE.
  if (!hasLeadingPlus && defaultRegionIndex === -1) {
    resolver.setNoCallingCode();
    if (detectExtensionSuspect) {
      extensionSuspect = walkInputDetectingExtensionSuspect(resolver, input);
    } else {
      walkInput(resolver, input);
    }
    return {
      snapshot: resolver.snapshot,
      nationalPrefixPresent: false,
      readAsNational: false,
      callingCodeSeeded: false,
      extensionSuspect,
    };
  }

  // National-mode input reads the default region's metadata before any walk, which needs its calling code installed.
  if (!hasLeadingPlus && defaultRegionIndex !== -1) requireRegion(defaultRegionIndex);

  // National-mode digits beginning with the region's IDD prefix are internationally dialed: strip the
  // prefix and parse the remainder as international (libphonenumber FROM_NUMBER_WITH_IDD).
  let iddRemainder: string | null = null;
  let rawDigits: string | null = null;
  if (!hasLeadingPlus && defaultRegionIndex !== -1) {
    if (detectExtensionSuspect) {
      const collected: CollectedDigits = collectDigitsDetectingExtensionSuspect(input);
      extensionSuspect = collected.extensionSuspect;
      rawReadDone = true;
      rawDigits = collected.digits;
    } else {
      rawDigits = collectDigits(input);
    }
    iddRemainder = stripIddPrefix(rawDigits, registry.metadata, defaultRegionIndex);
  }

  const readAsNational: boolean = !hasLeadingPlus && defaultRegionIndex !== -1 && iddRemainder === null;

  // True once a redundant leading calling code is dropped. From then on the number behaves as if dialed
  // through that calling code, which makes the strip below prefer its main region over the default region.
  let leadingCallingCodeStripped = false;
  if (readAsNational) {
    const callingCodeIndex: number = getRegionCallingCodeIndex(registry.metadata, defaultRegionIndex);
    resolver.setCallingCodeIndex(callingCodeIndex);
    if (detectExtensionSuspect && !rawReadDone) {
      extensionSuspect = walkInputDetectingExtensionSuspect(resolver, input);
    } else {
      // The digits collected for the IDD check walk directly; the raw string is never rescanned.
      walkInput(resolver, rawDigits ?? input);
    }

    // National digits that redundantly begin with the region's own calling code: drop it and re-walk.
    // The national-prefix strip still runs below, matching libphonenumber's second pass in parseHelper.
    // The seeded code is a region's own, which guarantees a segment to judge the strip in.
    const seededSegment: Segment | null = resolver.segment;
    const leadingStripped: string | null =
      seededSegment === null
        ? null
        : applyLeadingCallingCodeStrip(
            resolver.getNationalNumber(),
            seededSegment,
            getCallingCodeDigits(registry.metadata, callingCodeIndex),
            defaultRegionIndex,
          );
    if (leadingStripped !== null) {
      resolver.setCallingCodeIndex(callingCodeIndex);
      walkInput(resolver, leadingStripped);
      leadingCallingCodeStripped = true;
    }
  } else {
    resolver.reset();
    const walkTarget: string = iddRemainder !== null ? iddRemainder : input;
    if (detectExtensionSuspect && !rawReadDone) {
      extensionSuspect = walkInputDetectingExtensionSuspect(resolver, walkTarget);
    } else {
      walkInput(resolver, walkTarget);
    }
  }

  // Strip the national prefix against the default region - but once a leading calling code is extracted
  // (or the input is international), against that calling code's main region (libphonenumber's region
  // switch in maybeExtractCountryCode). The strip is judged in the calling code's segment. An incomplete
  // '+' calling code has none, which skips the strip.
  const segment: Segment | null = resolver.segment;
  const stripRegionIndex: number =
    readAsNational && !leadingCallingCodeStripped
      ? defaultRegionIndex
      : resolvePrimaryRegionIndex(resolver.callingCodeState, defaultRegionIndex);
  const nationalDigits: string = resolver.getNationalNumber();
  const stripped: string | null =
    segment === null ? null : applyNationalPrefixStrip(nationalDigits, resolver.endState, segment, stripRegionIndex);

  let nationalPrefixPresent = false;
  if (stripped !== null) {
    if (readAsNational) {
      const nationalPrefix: string | undefined = getRegionNationalPrefix(registry.metadata, defaultRegionIndex);
      nationalPrefixPresent = !!nationalPrefix && nationalDigits.startsWith(nationalPrefix);
    }
    resolver.setCallingCodeIndex(resolver.callingCodeIndex);
    walkInput(resolver, stripped);
  }

  requireWalkedCallingCode(resolver);
  requireDefaultRegionForLengths(resolver, defaultRegionIndex);
  return {
    snapshot: resolver.snapshot,
    nationalPrefixPresent,
    readAsNational,
    callingCodeSeeded: false,
    extensionSuspect,
  };
}

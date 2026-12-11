import { BinaryFilter, NumberTypeFilter } from '@telixon/core/models';
import { getRegistry } from '@telixon/core/registry';
import {
  findCandidate,
  forEachCandidate,
  forEachSegmentExactRegion,
  getCandidateFixedDigitsEndTypeMask,
  getCandidateReachableTypeMaskFrom,
  getCandidateTypeProfile,
  getMaxLength,
  getRegionGeneralDescTypePosition,
  getRegionTypePositionMask,
  getSegmentExactTypeMask,
  getSegmentExactTypeMaskFrom,
  getTypeProfileLengthMask,
  hasSegmentExactMatch,
  isFixedDigitsEnd,
  Metadata,
  Segment,
  SEGMENT_DEAD,
  stepSegment,
} from '@telixon/engine';
import { NumberResolverSnapshot, NumberTypeProfileRef } from './models';
import { isGeneralDescProfile } from './utils/is-general-desc-profile';
import { stateMatchesFilters } from './utils/state-matches-filters';

// Resolution context for one snapshot: the candidates describe the live branch below the end state, the exact layer terminals at/above; candidacy unions both (R4).
interface ResolveContext {
  readonly metadata: Metadata;
  // The calling code's segment; the national digits walk it from the root.
  readonly segment: Segment;
  readonly length: number;
  readonly endState: number;
  readonly hasTerminals: boolean;
  readonly nationalDigits: string;
  readonly regionFilter: BinaryFilter | null;
  readonly numberTypeFilter: NumberTypeFilter | null;
}

function makeContext(snapshot: NumberResolverSnapshot, segment: Segment): ResolveContext {
  return {
    metadata: getRegistry().metadata,
    segment,
    length: snapshot.nationalDigits.length,
    endState: snapshot.endState,
    hasTerminals: hasSegmentExactMatch(segment, snapshot.endState),
    nationalDigits: snapshot.nationalDigits,
    regionFilter: snapshot.regionFilter,
    numberTypeFilter: snapshot.numberTypeFilter,
  };
}

function isRegionExcluded(context: ResolveContext, regionIndex: number): boolean {
  return context.regionFilter !== null && context.regionFilter[regionIndex] === 0;
}

// Concrete type positions in play for the region: the filter's when one is set, every position below the general description otherwise.
function concreteTypePositionMask(context: ResolveContext, regionIndex: number): number {
  if (context.numberTypeFilter !== null) {
    return getRegionTypePositionMask(context.metadata, regionIndex, context.numberTypeFilter);
  }
  return ~(1 << getRegionGeneralDescTypePosition(context.metadata, regionIndex));
}

// Positions a profile may resolve to: the concrete ones in play plus the general description, which stays as the structural fallback under any filter.
function profileTypePositionMask(context: ResolveContext, regionIndex: number): number {
  return (
    concreteTypePositionMask(context, regionIndex) |
    (1 << getRegionGeneralDescTypePosition(context.metadata, regionIndex))
  );
}

function isConcrete(context: ResolveContext, profile: NumberTypeProfileRef): boolean {
  return !isGeneralDescProfile(context.metadata, profile);
}

// Deepest walk state whose candidates list the region. The engine carries a candidate only while a concrete type of the region still accepts the digits. A region matched by its general description alone has none at the end state. Its general-description profile is read from the last state listing it.
function findCandidateAlongWalk(context: ResolveContext, regionIndex: number): number {
  const { segment } = context;
  let entry: number = findCandidate(segment, 0, regionIndex);
  let state: number = 0;
  const digits: string = context.nationalDigits;
  for (let i = 0; i < digits.length; i++) {
    state = stepSegment(segment, state, digits.charCodeAt(i) - 48);
    if (state === SEGMENT_DEAD) break;
    const candidate: number = findCandidate(segment, state, regionIndex);
    if (candidate !== -1) entry = candidate;
  }
  return entry;
}

// First admitted type of the mask as a profile ref (lowest type position first, the priority Google resolves in). The profile id comes from the candidate at the end state, or from the walk when the region has none there.
function profileFromMask(
  context: ResolveContext,
  candidate: number,
  regionIndex: number,
  candidateMask: number,
): NumberTypeProfileRef | null {
  if (candidateMask === 0) return null;

  const entry: number = candidate !== -1 ? candidate : findCandidateAlongWalk(context, regionIndex);
  if (entry === -1) return null;

  const mask: number = candidateMask & profileTypePositionMask(context, regionIndex);
  if (mask === 0) return null;

  const typePosition: number = 31 - Math.clz32(mask & -mask);
  return {
    regionIndex,
    numberTypeIndex: typePosition,
    numberTypeProfileId: getCandidateTypeProfile(context.segment, entry, typePosition),
  };
}

// Partial candidacy at the end state (R4): candidate types below unioned with exact acceptance above, over every total >= minTotal.
function futureCandidateMask(
  context: ResolveContext,
  candidate: number,
  regionIndex: number,
  minTotal: number,
): number {
  const exact: number = getSegmentExactTypeMaskFrom(context.segment, context.endState, regionIndex, minTotal);
  if (candidate === -1) return exact;
  return exact | getCandidateReachableTypeMaskFrom(context.segment, candidate, minTotal);
}

// Exact probe: types whose pattern accepts the entire typed number (exact layer, accumulated).
function exactProfileAt(context: ResolveContext, regionIndex: number): NumberTypeProfileRef | null {
  const exactMask: number = getSegmentExactTypeMask(context.segment, context.endState, regionIndex, context.length);
  if (exactMask === 0) return null;
  const entry: number = findCandidate(context.segment, context.endState, regionIndex);
  return profileFromMask(context, entry, regionIndex, exactMask);
}

// Partial probe: types that can still grow to an achievable total from here.
function partialProfileAt(context: ResolveContext, regionIndex: number): NumberTypeProfileRef | null {
  const entry: number = findCandidate(context.segment, context.endState, regionIndex);
  return profileFromMask(context, entry, regionIndex, futureCandidateMask(context, entry, regionIndex, context.length));
}

// Exact matches across regions: concrete preferred-then-fallback; among generalDesc, a region live at the end state wins, then preferred.
function resolveAnyExact(context: ResolveContext, preferredRegionIndex: number): NumberTypeProfileRef | null {
  let concretePreferred: NumberTypeProfileRef | null = null;
  let concreteFallback: NumberTypeProfileRef | null = null;
  let generalScopedPreferred: NumberTypeProfileRef | null = null;
  let generalScoped: NumberTypeProfileRef | null = null;
  let generalPreferred: NumberTypeProfileRef | null = null;
  let generalFallback: NumberTypeProfileRef | null = null;

  forEachSegmentExactRegion(context.segment, context.endState, context.length, (regionIndex, exactTypeMask) => {
    if (isRegionExcluded(context, regionIndex)) return;

    const entry: number = findCandidate(context.segment, context.endState, regionIndex);
    const profile = profileFromMask(context, entry, regionIndex, exactTypeMask);
    if (!profile) return;

    const isPreferred: boolean = regionIndex === preferredRegionIndex;
    if (!isConcrete(context, profile)) {
      if (entry !== -1 && isPreferred && !generalScopedPreferred) generalScopedPreferred = profile;
      else if (entry !== -1 && !generalScoped) generalScoped = profile;
      else if (isPreferred && !generalPreferred) generalPreferred = profile;
      else if (!generalFallback) generalFallback = profile;
      return;
    }

    if (isPreferred) {
      concretePreferred = profile;
      return true;
    }
    if (!concreteFallback) concreteFallback = profile;
  });

  return (
    concretePreferred ??
    concreteFallback ??
    generalScopedPreferred ??
    generalScoped ??
    generalPreferred ??
    generalFallback
  );
}

// One pass over non-preferred regions: the first concrete partial and the first generalDesc partial.
interface FallbackPartials {
  readonly concrete: NumberTypeProfileRef | null;
  readonly general: NumberTypeProfileRef | null;
}

function resolveFallbackPartials(context: ResolveContext, preferredRegionIndex: number): FallbackPartials {
  let concrete: NumberTypeProfileRef | null = null;
  let general: NumberTypeProfileRef | null = null;

  forEachCandidate(context.segment, context.endState, (candidate, regionIndex) => {
    if (isRegionExcluded(context, regionIndex) || regionIndex === preferredRegionIndex) return;

    const profile = profileFromMask(
      context,
      candidate,
      regionIndex,
      futureCandidateMask(context, candidate, regionIndex, context.length),
    );
    if (!profile) return;

    if (isConcrete(context, profile)) {
      concrete = profile;
      return true;
    }
    if (!general) general = profile;
  });

  return { concrete, general };
}

// Strict mode never leaves the preferred region: exact first, then partial.
function resolveStrictPreferred(context: ResolveContext, preferredRegionIndex: number): NumberTypeProfileRef | null {
  if (isRegionExcluded(context, preferredRegionIndex)) return null;

  let generalProfile: NumberTypeProfileRef | null = null;

  if (context.hasTerminals) {
    const profile = exactProfileAt(context, preferredRegionIndex);
    if (profile && isConcrete(context, profile)) return profile;
    if (profile) generalProfile = profile;
  }

  const profile = partialProfileAt(context, preferredRegionIndex);
  if (profile && isConcrete(context, profile)) return profile;
  if (profile && !generalProfile) generalProfile = profile;

  return generalProfile;
}

// Resolution order: anchored exact, any exact (preferred first), preferred partial, anchored partial, fallback partial, generalDesc partial.
export function resolveProfile(
  snapshot: NumberResolverSnapshot,
  preferredRegionIndex: number,
): NumberTypeProfileRef | null {
  // Region and type data live in the calling code's segment; a walk still spelling the calling code resolves nothing.
  const segment: Segment | null = snapshot.segment;
  if (segment === null) return null;

  const context: ResolveContext = makeContext(snapshot, segment);

  if (snapshot.strict && preferredRegionIndex !== -1) {
    return resolveStrictPreferred(context, preferredRegionIndex);
  }

  const anchoredRegionIndex: number = resolveAnchoredRegionIndex(context, snapshot);

  if (context.hasTerminals) {
    if (anchoredRegionIndex !== -1 && !isRegionExcluded(context, anchoredRegionIndex)) {
      const anchoredExact = exactProfileAt(context, anchoredRegionIndex);
      if (anchoredExact && isConcrete(context, anchoredExact)) return anchoredExact;
    }

    const anyExact = resolveAnyExact(context, preferredRegionIndex);
    if (anyExact) return anyExact;
  }

  let preferredPartial: NumberTypeProfileRef | null = null;
  if (preferredRegionIndex !== -1 && !isRegionExcluded(context, preferredRegionIndex)) {
    preferredPartial = partialProfileAt(context, preferredRegionIndex);
    if (preferredPartial && isConcrete(context, preferredPartial)) return preferredPartial;
  }

  if (
    anchoredRegionIndex !== -1 &&
    anchoredRegionIndex !== preferredRegionIndex &&
    !isRegionExcluded(context, anchoredRegionIndex)
  ) {
    const profile = partialProfileAt(context, anchoredRegionIndex);
    if (profile) return profile;
  }

  const fallback: FallbackPartials = resolveFallbackPartials(context, preferredRegionIndex);
  if (fallback.concrete) return fallback.concrete;

  // GeneralDesc tail: the preferred region's partial (general here, concrete returned above).
  return preferredPartial ?? fallback.general;
}

// Unique concrete region with a terminal at this state whose profile can still reach the full length.
function uniqueConcreteTerminalRegionAt(context: ResolveContext, state: number, totalDigits: number): number {
  let uniqueRegionIndex = -1;
  let multiple = false;

  forEachCandidate(context.segment, state, (candidate, regionIndex) => {
    if (isRegionExcluded(context, regionIndex)) return;

    let mask: number =
      getCandidateFixedDigitsEndTypeMask(context.segment, candidate) & concreteTypePositionMask(context, regionIndex);

    let reachable = false;
    while (mask !== 0 && !reachable) {
      const typePosition: number = 31 - Math.clz32(mask & -mask);
      mask &= mask - 1;

      const profileId: number = getCandidateTypeProfile(context.segment, candidate, typePosition);
      if (totalDigits <= getMaxLength(getTypeProfileLengthMask(context.segment, profileId))) {
        reachable = true;
      }
    }
    if (!reachable) return;

    if (uniqueRegionIndex === -1) {
      uniqueRegionIndex = regionIndex;
      return;
    }
    if (uniqueRegionIndex !== regionIndex) {
      multiple = true;
      return true;
    }
  });

  return multiple ? -1 : uniqueRegionIndex;
}

// The anchor: latest digit position whose state has a single concrete terminal region reaching the full length (keeps the region stable while typing).
function resolveAnchoredRegionIndex(context: ResolveContext, snapshot: NumberResolverSnapshot): number {
  const totalDigits: number = snapshot.nationalDigits.length;
  if (totalDigits === 0) return -1;

  const { segment } = context;
  const filtersActive: boolean = snapshot.regionFilter !== null || snapshot.numberTypeFilter !== null;

  // Only states carrying a terminal can anchor; the re-walk from the segment root collects them.
  const terminalStates: number[] = [];
  let state: number = 0;
  for (let i = 0; i < totalDigits; i++) {
    state = stepSegment(segment, state, snapshot.nationalDigits.charCodeAt(i) - 48);
    if (state === SEGMENT_DEAD) break;
    if (filtersActive && !stateMatchesFilters(segment, state, snapshot.regionFilter, snapshot.numberTypeFilter)) break;
    if (isFixedDigitsEnd(segment, state)) terminalStates.push(state);
  }

  for (let position = terminalStates.length - 1; position >= 0; position--) {
    const regionIndex: number = uniqueConcreteTerminalRegionAt(context, terminalStates[position]!, totalDigits);
    if (regionIndex !== -1) return regionIndex;
  }

  return -1;
}

export function resolveLatestConcreteRegionIndex(snapshot: NumberResolverSnapshot): number {
  const segment: Segment | null = snapshot.segment;
  if (segment === null) return -1;
  return resolveAnchoredRegionIndex(makeContext(snapshot, segment), snapshot);
}

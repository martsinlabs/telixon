import { NumberType, RegionCode } from '@telixon/core';

// Types we sample one Google example per region for (UNKNOWN has no examples; FIXED_LINE_OR_MOBILE only echoes a fixed-line/mobile example, so neither is sampled).
export interface SampledType {
  readonly name: NumberType;
  readonly id: number;
}

// One sampled number: a Google example for a numbering plan and type, in E.164 form. The plan is a region, or a non-geographical calling code, which carries no region.
export interface CorpusEntry {
  readonly callingCode: string;
  readonly region: RegionCode | null;
  readonly sampledType: NumberType;
  readonly e164: string;
}

// Per-number outcome for every compared method, from either side.
export interface MethodResults {
  readonly isValid: boolean;
  readonly isPossible: boolean;
  readonly isPossibleWithReason: string;
  readonly getNumberType: NumberType;
  readonly getNationalNumber: string;
  readonly getCallingCode: string | null;
  readonly getExtension: string | null;
  // Null for a number under a non-geographical calling code, which Google files under 001 and the core reports with no region.
  readonly getRegion: string | null;
  readonly formatE164: string | null;
  readonly formatNational: string | null;
  readonly formatInternational: string | null;
  readonly formatRfc3966: string | null;
}

export interface Oracle {
  // The google/libphonenumber commit the oracle is loaded at (identical to the engine's commit).
  readonly commit: string;
  readonly sampledTypes: readonly SampledType[];
  supportedRegions(): readonly string[];
  // The calling codes Google files under no region (its global network calling codes), as digit strings in Google's order.
  globalNetworkCallingCodes(): readonly string[];
  // Google's example number for a region and type as E.164, or null when none exists.
  sampleExampleE164(regionCode: string, typeId: number): string | null;
  // Google's example number for a non-geographical calling code and type as E.164, or null when none exists.
  sampleNonGeographicalExampleE164(callingCode: string, typeId: number): string | null;
  // The oracle's verdict for every compared method, or null when Google rejects the input; `regionCode` reads national form (no '+'), like Telixon's defaultRegion.
  evaluate(input: string, regionCode?: string): MethodResults | null;
  // Google isNumberMatch over two raw strings, as the MatchType name.
  matchNumbers(first: string, second: string): string;
  // Google's country calling code for a region, as a string ('0' for an unknown region).
  countryCallingCode(regionCode: string): string;
  // The subset of `candidates` Google judges the number valid for (isValidNumberForRegion), joined
  // by ',' in candidate order, or null when Google rejects the input at parse.
  validForRegions(input: string, regionCode: string | undefined, candidates: readonly string[]): string | null;
  // Google's AsYouTypeFormatter snapshot after each input character of `input` (one entry per character); `regionCode` reads national form, null when the input carries its calling code.
  asYouType(regionCode: string | null, input: string): readonly string[];
  // The national-format digits a user types for `e164` (national prefix + NSN), or null if unparseable.
  nationalInputDigits(e164: string): string | null;
}

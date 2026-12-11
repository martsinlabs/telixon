import { NumberType } from '@telixon/core';
import provenance from '@telixon/engine/PROVENANCE.json';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { Oracle, SampledType } from './types';

// Google publishes no npm package: its JS port lives as Closure-coupled source. We fetch it at the engine's commit and run it on google-closure-library, so any mismatch is a real engine bug.
const SOURCE_FILES = [
  'phonemetadata.pb.js',
  'phonenumber.pb.js',
  'metadata.js',
  'phonenumberutil.js',
  'asyoutypeformatter.js',
] as const;

// Closure modules the .pb.js sources expect loaded before they run.
const CLOSURE_DEPENDENCIES = [
  'goog.object',
  'goog.string',
  'goog.string.StringBuffer',
  'goog.proto2.Message',
  'goog.proto2.Descriptor',
  'goog.proto2.PbLiteSerializer',
] as const;

const CACHE_DIR = join(dirname(fileURLToPath(import.meta.url)), '.cache');
const SOURCE_BASE_URL = 'https://raw.githubusercontent.com/google/libphonenumber';

// Types we sample one Google example per region for (UNKNOWN has no examples; FIXED_LINE_OR_MOBILE only echoes a fixed-line/mobile example, so neither is sampled).
const SAMPLED_TYPE_NAMES: readonly NumberType[] = [
  'FIXED_LINE',
  'MOBILE',
  'TOLL_FREE',
  'PREMIUM_RATE',
  'SHARED_COST',
  'VOIP',
  'PERSONAL_NUMBER',
  'PAGER',
  'UAN',
  'VOICEMAIL',
];

// Google's code for no region; the formatter reads it only while the input carries no calling code.
const UNKNOWN_REGION = 'ZZ';

// Minimal shapes of the closure objects we touch: the closure load is the system boundary, untyped globals narrowed here once.
interface OracleNumber {
  getCountryCodeOrDefault(): number;
  getExtension(): string | undefined;
}

// One number type's description in Google's metadata; the example number is all the oracle reads from it.
interface OracleNumberDescription {
  hasExampleNumber(): boolean;
  getExampleNumber(): string;
}

// The metadata of one numbering plan, read through the description getter of each type.
interface OracleMetadata {
  getFixedLine(): OracleNumberDescription;
  getMobile(): OracleNumberDescription;
  getTollFree(): OracleNumberDescription;
  getPremiumRate(): OracleNumberDescription;
  getSharedCost(): OracleNumberDescription;
  getPersonalNumber(): OracleNumberDescription;
  getVoip(): OracleNumberDescription;
  getPager(): OracleNumberDescription;
  getUan(): OracleNumberDescription;
  getVoicemail(): OracleNumberDescription;
}

interface OracleUtil {
  getSupportedRegions(): string[];
  getSupportedGlobalNetworkCallingCodes(): number[];
  getMetadataForNonGeographicalRegion(callingCode: number): OracleMetadata | null;
  getExampleNumberForType(regionCode: string, typeId: number): OracleNumber | null;
  parse(value: string, region: string | undefined): OracleNumber;
  isNumberMatch(first: string, second: string): number;
  format(number: OracleNumber, format: number): string;
  getNationalSignificantNumber(number: OracleNumber): string;
  getRegionCodeForNumber(number: OracleNumber): string | null | undefined;
  getNumberType(number: OracleNumber): number;
  isPossibleNumber(number: OracleNumber): boolean;
  isPossibleNumberWithReason(number: OracleNumber): number;
  isValidNumber(number: OracleNumber): boolean;
  isValidNumberForRegion(number: OracleNumber, regionCode: string): boolean;
  getCountryCodeForRegion(regionCode: string): number;
}

// Google's progressive formatter: one formatted snapshot per input character.
interface OracleAsYouTypeFormatter {
  inputDigit(nextCharacter: string): string;
}

interface PhoneNumbersNamespace {
  PhoneNumberUtil: {
    getInstance(): OracleUtil;
    REGION_CODE_FOR_NON_GEO_ENTITY: string;
    ValidationResult: Record<string, number>;
    MatchType: {
      NOT_A_NUMBER: number;
      NO_MATCH: number;
      SHORT_NSN_MATCH: number;
      NSN_MATCH: number;
      EXACT_MATCH: number;
    };
  };
  PhoneNumberType: Record<NumberType | 'UNKNOWN', number>;
  PhoneNumberFormat: Record<'E164' | 'INTERNATIONAL' | 'NATIONAL' | 'RFC3966', number>;
  AsYouTypeFormatter: new (regionCode: string) => OracleAsYouTypeFormatter;
}

interface ClosureGlobal {
  require(name: string): void;
  global: { i18n: { phonenumbers: PhoneNumbersNamespace } };
}

declare global {
  // Installed on the global object by google-closure-library's nodejs bootstrap.
  var goog: ClosureGlobal | undefined;
}

// Downloads Google's phonenumber sources at `commit` into `.cache/<commit>/` once.
async function ensureSources(commit: string): Promise<string> {
  const dir = join(CACHE_DIR, commit);
  mkdirSync(dir, { recursive: true });
  for (const file of SOURCE_FILES) {
    const target = join(dir, file);
    if (existsSync(target)) continue;
    const url = `${SOURCE_BASE_URL}/${commit}/javascript/i18n/phonenumbers/${file}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch ${url}: HTTP ${response.status}`);
    writeFileSync(target, await response.text());
  }
  return dir;
}

// Boots closure-library, loads Google's phonenumber sources, and returns the i18n.phonenumbers namespace.
function loadPhoneNumbersNamespace(dir: string): PhoneNumbersNamespace {
  const require = createRequire(import.meta.url);
  require('google-closure-library/closure/goog/bootstrap/nodejs.js'); // installs the global `goog`
  const goog = globalThis.goog;
  if (!goog) throw new Error('google-closure-library did not install the goog global');
  for (const dependency of CLOSURE_DEPENDENCIES) goog.require(dependency);
  for (const file of SOURCE_FILES) vm.runInThisContext(readFileSync(join(dir, file), 'utf8'), { filename: file });
  return goog.global.i18n.phonenumbers;
}

// Google PhoneNumberType ids -> Telixon NumberType names. Unmapped ids (UNKNOWN) fall back to 'UNKNOWN' at the call site.
function buildNumberTypeNames(types: PhoneNumbersNamespace['PhoneNumberType']): Record<number, NumberType> {
  return {
    [types.FIXED_LINE]: 'FIXED_LINE',
    [types.MOBILE]: 'MOBILE',
    [types.FIXED_LINE_OR_MOBILE]: 'FIXED_LINE_OR_MOBILE',
    [types.TOLL_FREE]: 'TOLL_FREE',
    [types.PREMIUM_RATE]: 'PREMIUM_RATE',
    [types.SHARED_COST]: 'SHARED_COST',
    [types.VOIP]: 'VOIP',
    [types.PERSONAL_NUMBER]: 'PERSONAL_NUMBER',
    [types.PAGER]: 'PAGER',
    [types.UAN]: 'UAN',
    [types.VOICEMAIL]: 'VOICEMAIL',
  };
}

// Google PhoneNumberType ids -> the getter of that type's description in a plan's metadata, as Google's getNumberDescByType reads them.
function buildDescriptionGetters(
  types: PhoneNumbersNamespace['PhoneNumberType'],
): Record<number, (metadata: OracleMetadata) => OracleNumberDescription> {
  return {
    [types.FIXED_LINE]: (metadata) => metadata.getFixedLine(),
    [types.MOBILE]: (metadata) => metadata.getMobile(),
    [types.TOLL_FREE]: (metadata) => metadata.getTollFree(),
    [types.PREMIUM_RATE]: (metadata) => metadata.getPremiumRate(),
    [types.SHARED_COST]: (metadata) => metadata.getSharedCost(),
    [types.VOIP]: (metadata) => metadata.getVoip(),
    [types.PERSONAL_NUMBER]: (metadata) => metadata.getPersonalNumber(),
    [types.PAGER]: (metadata) => metadata.getPager(),
    [types.UAN]: (metadata) => metadata.getUan(),
    [types.VOICEMAIL]: (metadata) => metadata.getVoicemail(),
  };
}

// Google names the region of a number under a non-geographical calling code 001. The core reports no region there, and the oracle answers in the core's vocabulary.
function toRegion(regionCode: string | null | undefined, nonGeographicalRegionCode: string): string | null {
  return regionCode === undefined || regionCode === null || regionCode === nonGeographicalRegionCode
    ? null
    : regionCode;
}

// Reverse of the ValidationResult enum: id -> name. Google's INVALID_COUNTRY_CODE names the E.164
// calling code; map it to Telixon's INVALID_CALLING_CODE so the oracle compares in our vocabulary.
function buildValidationResultNames(util: PhoneNumbersNamespace['PhoneNumberUtil']): Record<number, string> {
  return Object.fromEntries(
    Object.entries(util.ValidationResult).map(([name, id]) => [
      id,
      name === 'INVALID_COUNTRY_CODE' ? 'INVALID_CALLING_CODE' : name,
    ]),
  );
}

export async function loadOracle(): Promise<Oracle> {
  const commit: string = provenance.source.commit;
  const dir = await ensureSources(commit);
  const ph = loadPhoneNumbersNamespace(dir);
  const util = ph.PhoneNumberUtil.getInstance();

  const numberTypeName = buildNumberTypeNames(ph.PhoneNumberType);
  const descriptionGetter = buildDescriptionGetters(ph.PhoneNumberType);
  const nonGeographicalRegionCode: string = ph.PhoneNumberUtil.REGION_CODE_FOR_NON_GEO_ENTITY;
  const validationResultName = buildValidationResultNames(ph.PhoneNumberUtil);
  const matchTypeName: Record<number, string> = {
    [ph.PhoneNumberUtil.MatchType.NOT_A_NUMBER]: 'NOT_A_NUMBER',
    [ph.PhoneNumberUtil.MatchType.NO_MATCH]: 'NO_MATCH',
    [ph.PhoneNumberUtil.MatchType.SHORT_NSN_MATCH]: 'SHORT_NSN_MATCH',
    [ph.PhoneNumberUtil.MatchType.NSN_MATCH]: 'NSN_MATCH',
    [ph.PhoneNumberUtil.MatchType.EXACT_MATCH]: 'EXACT_MATCH',
  };
  const sampledTypes: readonly SampledType[] = SAMPLED_TYPE_NAMES.map((name) => ({
    name,
    id: ph.PhoneNumberType[name],
  }));

  return {
    commit,
    sampledTypes,
    supportedRegions: () => util.getSupportedRegions(),
    globalNetworkCallingCodes: () => util.getSupportedGlobalNetworkCallingCodes().map(String),
    sampleExampleE164: (regionCode, typeId) => {
      let example: OracleNumber | null;
      try {
        example = util.getExampleNumberForType(regionCode, typeId);
      } catch {
        return null;
      }
      if (!example) return null;
      try {
        return util.format(example, ph.PhoneNumberFormat.E164);
      } catch {
        return null;
      }
    },
    // Google's JS port samples a type only for a region; the example of a non-geographical calling code is read from the type's description, as the Java port does.
    sampleNonGeographicalExampleE164: (callingCode, typeId) => {
      const metadata: OracleMetadata | null = util.getMetadataForNonGeographicalRegion(Number(callingCode));
      const getDescription = descriptionGetter[typeId];
      if (!metadata || getDescription === undefined) return null;
      const description: OracleNumberDescription = getDescription(metadata);
      if (!description.hasExampleNumber()) return null;
      try {
        const example: OracleNumber = util.parse(`+${callingCode}${description.getExampleNumber()}`, undefined);
        return util.format(example, ph.PhoneNumberFormat.E164);
      } catch {
        return null;
      }
    },
    matchNumbers: (first, second) => {
      const matchId: number = util.isNumberMatch(first, second);
      return matchTypeName[matchId] ?? String(matchId);
    },
    evaluate: (input, regionCode) => {
      let parsed: OracleNumber;
      try {
        parsed = util.parse(input, regionCode);
      } catch {
        return null;
      }
      const typeId = util.getNumberType(parsed);
      const reasonId = util.isPossibleNumberWithReason(parsed);
      const possible = util.isPossibleNumber(parsed);
      // E.164 is formatted for every parsed number, as libphonenumber does. The three other formats gate on possibility, matching telixon.
      return {
        isValid: util.isValidNumber(parsed),
        isPossible: possible,
        isPossibleWithReason: validationResultName[reasonId] ?? String(reasonId),
        getNumberType: numberTypeName[typeId] ?? 'UNKNOWN',
        getNationalNumber: util.getNationalSignificantNumber(parsed),
        getCallingCode: String(parsed.getCountryCodeOrDefault()),
        getExtension: parsed.getExtension() || null,
        getRegion: toRegion(util.getRegionCodeForNumber(parsed), nonGeographicalRegionCode),
        formatE164: util.format(parsed, ph.PhoneNumberFormat.E164),
        formatNational: possible ? util.format(parsed, ph.PhoneNumberFormat.NATIONAL) : null,
        formatInternational: possible ? util.format(parsed, ph.PhoneNumberFormat.INTERNATIONAL) : null,
        formatRfc3966: possible ? util.format(parsed, ph.PhoneNumberFormat.RFC3966) : null,
      };
    },
    countryCallingCode: (regionCode) => String(util.getCountryCodeForRegion(regionCode)),
    validForRegions: (input, regionCode, candidates) => {
      let parsed: OracleNumber;
      try {
        parsed = util.parse(input, regionCode);
      } catch {
        return null;
      }
      return candidates.filter((candidate) => util.isValidNumberForRegion(parsed, candidate)).join(',');
    },
    asYouType: (regionCode, input) => {
      const formatter = new ph.AsYouTypeFormatter(regionCode ?? UNKNOWN_REGION);
      const snapshots: string[] = [];
      for (const character of input) snapshots.push(formatter.inputDigit(character));
      return snapshots;
    },
    nationalInputDigits: (e164) => {
      let parsed: OracleNumber;
      try {
        parsed = util.parse(e164, undefined);
      } catch {
        return null;
      }
      return util.format(parsed, ph.PhoneNumberFormat.NATIONAL).replace(/\D/g, '');
    },
  };
}

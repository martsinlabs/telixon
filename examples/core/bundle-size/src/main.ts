import {
  CallingCodeNotInstalledError,
  createInternationalInputController,
  createNationalInputController,
  getCallingCodeForRegion,
  getPlaceholders,
  installRegions,
  isCallingCodeInstalled,
  isNationalPrefixOptional,
  isRegionInstalled,
  parsePhoneNumber,
  REGION_CODES,
  regionSupportsNumberTypes,
  whenCallingCodeInstalled,
  whenRegionInstalled,
  type InputController,
  type NumberType,
  type PhoneNumber,
  type RegionCode,
} from '@telixon/core';
import { loadAndInstallAllRegions } from '@telixon/core/all-lazy';
import US from '@telixon/core/regions/US';

// Exercises the entire public API, which makes the measured initial bundle a ceiling for any application.

const SAMPLE = '+12015550123';
const REGION: RegionCode = 'US';
const NUMBER_TYPE: NumberType = 'MOBILE';
const OTHER_REGION: RegionCode = 'GB';
const OTHER_SAMPLE = '+442071838750';

async function main(): Promise<void> {
  // A read of a calling code not installed throws CallingCodeNotInstalledError. Touch the class so it ships.
  let guard = 'installed';
  try {
    parsePhoneNumber(OTHER_SAMPLE);
  } catch (error) {
    guard = error instanceof CallingCodeNotInstalledError ? 'guarded before install' : 'unexpected';
  }

  // One region rides in the initial chunk; the rest arrive as a lazy chunk.
  installRegions(US);
  const otherInstalled = whenRegionInstalled(OTHER_REGION);
  const otherCodeInstalled = whenCallingCodeInstalled(getCallingCodeForRegion(OTHER_REGION));
  await loadAndInstallAllRegions();
  await otherInstalled;
  await otherCodeInstalled;

  const lines = [guard, ...describeNumber(parsePhoneNumber(SAMPLE)), ...describeRegion(), ...driveControllers()];
  render(lines);
}

// Every PhoneNumber query method, so none is dropped from the bundle.
function describeNumber(number: PhoneNumber): string[] {
  return [
    `valid: ${number.isValid()}`,
    `possible: ${number.isPossible()}`,
    `possibleWithReason: ${JSON.stringify(number.isPossibleWithReason())}`,
    `validationError: ${String(number.getValidationError())}`,
    `numberType: ${String(number.getNumberType())}`,
    `nationalNumber: ${number.getNationalNumber()}`,
    `callingCode: ${String(number.getCallingCode())}`,
    `region: ${String(number.getRegion())}`,
    `e164: ${String(number.formatE164())}`,
    `national: ${String(number.formatNational())}`,
    `international: ${String(number.formatInternational())}`,
    `uri: ${String(number.formatRfc3966())}`,
  ];
}

// The standalone helpers and the region queries.
function describeRegion(): string[] {
  return [
    `regions: ${REGION_CODES.length}`,
    `installed: ${isRegionInstalled(REGION)}`,
    `installed calling code: ${isCallingCodeInstalled(getCallingCodeForRegion(REGION))}`,
    `callingCode(${REGION}): ${getCallingCodeForRegion(REGION)}`,
    `supports ${NUMBER_TYPE}: ${regionSupportsNumberTypes(REGION, [NUMBER_TYPE])}`,
    `nationalPrefixOptional: ${isNationalPrefixOptional(REGION, NUMBER_TYPE)}`,
    `placeholders: ${JSON.stringify(getPlaceholders(REGION, NUMBER_TYPE))}`,
  ];
}

function driveControllers(): string[] {
  return [
    `national: ${exerciseController(createNationalInputController({ defaultRegion: REGION }))}`,
    `international: ${exerciseController(createInternationalInputController())}`,
  ];
}

// Calls every InputController member, so the controller implementation ships.
function exerciseController(controller: InputController): string {
  controller.setRegionFilter([REGION]);
  controller.setNumberTypeFilter([NUMBER_TYPE]);
  controller.setRegion(REGION);
  let state = controller.setValue('');
  state = controller.insert(state.value, '2015550123', state.value.length, state.value.length);
  state = controller.deleteBackward(state.value, state.value.length, state.value.length);
  state = controller.deleteForward(state.value, 0, 0);
  if (controller.canUndo) state = controller.undo();
  if (controller.canRedo) state = controller.redo();
  const live = controller.currentState;
  const formatted = String(controller.getPhoneNumber().formatInternational());
  controller.clearHistory();
  return `${state.value}/${live.value} (${formatted})`;
}

function render(lines: readonly string[]): void {
  const app = document.querySelector('#app');
  if (app) app.textContent = lines.join('\n');
}

void main();

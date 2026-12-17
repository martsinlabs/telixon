import { createInternationalInputController, type InputController } from '#dist';
import { installAllRegions } from '#dist/all';
import { afterAll, test } from 'vitest';
import { consume, flushSink } from './consume';
import { CORPUS } from './corpus';
import './require-fresh-dist';
import { BENCH_TEST_TIMEOUT } from './test-timeout';

installAllRegions();

afterAll(flushSink);

// Every sample calls the sink once per keystroke. A local binding keeps the export getter of Vite's module runner out of the measurement.
const sinkResult = consume;

const controller: InputController = createInternationalInputController({ initialValue: '' });

function typeFullNumber(numberString: string): { value: string; selectionEnd: number } {
  controller.setValue('');
  controller.clearHistory(); // isolate each number: undo/redo benches must unwind only this number's keystrokes.
  let value: string = '';
  let selectionEnd: number = 0;
  for (let characterIndex = 0; characterIndex < numberString.length; characterIndex++) {
    const state = controller.insert(value, numberString[characterIndex]!, selectionEnd, selectionEnd);
    value = state.value;
    selectionEnd = state.selectionEnd;
  }
  sinkResult(value);
  return { value, selectionEnd };
}

test('input-controller: type-through full number (corpus pass)', { timeout: BENCH_TEST_TIMEOUT }, async ({ bench }) => {
  await bench('insert per keystroke', () => {
    for (const entry of CORPUS) {
      typeFullNumber(entry.e164);
    }
  }).run();
});

test(
  'input-controller: type-through + core PhoneNumber query methods per keystroke (corpus pass)',
  { timeout: BENCH_TEST_TIMEOUT },
  async ({ bench }) => {
    await bench('insert + 7 query methods per keystroke', () => {
      for (const entry of CORPUS) {
        controller.setValue('');
        controller.clearHistory();
        let value: string = '';
        let selectionEnd: number = 0;
        for (let characterIndex = 0; characterIndex < entry.e164.length; characterIndex++) {
          const state = controller.insert(value, entry.e164[characterIndex]!, selectionEnd, selectionEnd);
          value = state.value;
          selectionEnd = state.selectionEnd;
          const phoneNumber = controller.getPhoneNumber();
          sinkResult(phoneNumber.isValid());
          sinkResult(phoneNumber.isPossible());
          sinkResult(phoneNumber.getNumberType());
          sinkResult(phoneNumber.getRegion());
          sinkResult(phoneNumber.getNationalNumber());
          sinkResult(phoneNumber.getCallingCode());
          sinkResult(phoneNumber.formatInternational());
        }
      }
    }).run();
  },
);

test(
  'input-controller: backspace at caret after full type-through (corpus pass)',
  { timeout: BENCH_TEST_TIMEOUT },
  async ({ bench }) => {
    await bench('deleteBackward per keystroke', () => {
      for (const entry of CORPUS) {
        const typed = typeFullNumber(entry.e164);
        let value: string = typed.value;
        let selectionEnd: number = typed.selectionEnd;
        while (selectionEnd > 0) {
          const state = controller.deleteBackward(value, selectionEnd, selectionEnd);
          value = state.value;
          selectionEnd = state.selectionEnd;
        }
      }
    }).run();
  },
);

test(
  'input-controller: type-through + undo + redo (corpus pass)',
  { timeout: BENCH_TEST_TIMEOUT },
  async ({ bench }) => {
    await bench('history cycle per number', () => {
      for (const entry of CORPUS) {
        typeFullNumber(entry.e164);
        controller.undo();
        controller.redo();
      }
    }).run();
  },
);

test(
  'input-controller: full undo back to empty + redo to full (corpus pass)',
  { timeout: BENCH_TEST_TIMEOUT },
  async ({ bench }) => {
    await bench('undo every keystroke, then redo every keystroke', () => {
      for (const entry of CORPUS) {
        typeFullNumber(entry.e164);
        while (controller.canUndo) controller.undo();
        while (controller.canRedo) controller.redo();
      }
    }).run();
  },
);

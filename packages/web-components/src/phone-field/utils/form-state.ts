import { isRegionCode } from '../../utils/region-code';
import { REGION_ENTRY, TEXT_ENTRY } from '../constants/form-state';
import type { WidgetWrite } from './widget-write';

/** Packs the text and its region into the state the form stores next to the value and hands back after navigation. */
export function toFormState(write: WidgetWrite): FormData {
  const state: FormData = new FormData();
  if (write.region !== null) state.set(REGION_ENTRY, write.region);
  state.set(TEXT_ENTRY, write.text);
  return state;
}

/** Unpacks a state the form hands back. Returns `null` for anything this field did not store. */
export function fromFormState(state: unknown): WidgetWrite | null {
  if (!(state instanceof FormData)) return null;
  const text: FormDataEntryValue | null = state.get(TEXT_ENTRY);
  if (typeof text !== 'string') return null;
  const region: FormDataEntryValue | null = state.get(REGION_ENTRY);
  return { region: typeof region === 'string' && isRegionCode(region) ? region : null, text };
}

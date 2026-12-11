import { ResolvedNumberState } from '../number-resolver/resolve-number';
import { capLeadingZeros } from './cap-leading-zeros';
import { ResolvedPhoneNumber } from './models';

// Builds the query view from one resolved state; every method reads a consistent point-in-time capture.
export function toResolvedPhoneNumber(
  resolved: ResolvedNumberState,
  defaultRegionIndex: number,
  extension: string | null,
): ResolvedPhoneNumber {
  const { snapshot } = resolved;
  return {
    segment: snapshot.segment,
    endState: snapshot.endState,
    callingCodeState: snapshot.callingCodeState,
    nationalDigits: capLeadingZeros(snapshot.nationalDigits),
    callingCode: snapshot.callingCodeDigits,
    callingCodeIndex: snapshot.callingCodeIndex,
    defaultRegionIndex,
    regionFilter: snapshot.regionFilter,
    numberTypeFilter: snapshot.numberTypeFilter,
    nationalPrefixPresent: resolved.nationalPrefixPresent,
    readAsNational: resolved.readAsNational,
    callingCodeSeeded: resolved.callingCodeSeeded,
    strict: snapshot.strict,
    extension,
  };
}

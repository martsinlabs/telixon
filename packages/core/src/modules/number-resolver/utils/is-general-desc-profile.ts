import { getRegionGeneralDescTypePosition, Metadata } from '@telixon/engine';
import { NumberTypeProfileRef } from '../models';

// A region lists its general pattern last. A profile resolved there means no concrete type accepts the digits yet.
export function isGeneralDescProfile(metadata: Metadata, profile: NumberTypeProfileRef): boolean {
  return profile.numberTypeIndex === getRegionGeneralDescTypePosition(metadata, profile.regionIndex);
}

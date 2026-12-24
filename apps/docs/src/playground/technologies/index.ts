import type { Technology, TechnologyModule } from '../models';
import { angularTechnology } from './angular';
import { coreTechnology } from './core';
import { webComponentsTechnology } from './web-components';
import { webSdkTechnology } from './web-sdk';

/** The tabs in the order of the layer stack, from the controller up to the framework. */
export const TECHNOLOGIES: readonly TechnologyModule[] = [
  coreTechnology,
  webSdkTechnology,
  webComponentsTechnology,
  angularTechnology,
];

export function technologyById(id: Technology): TechnologyModule {
  const technology: TechnologyModule | undefined = TECHNOLOGIES.find(
    (candidate: TechnologyModule): boolean => candidate.id === id,
  );
  if (technology === undefined) throw new Error(`No technology is registered as ${id}.`);
  return technology;
}

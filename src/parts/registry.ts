import type { PartSpec, PartType } from '../types/game';
import { bell } from './bell';
import type { PartModule } from './definition';
import { mirror } from './mirror';
import { plank } from './plank';

export const registeredParts = { plank, mirror, bell };
export type RegisteredPartType = keyof typeof registeredParts;

export const registeredSpecs = Object.fromEntries(
  Object.entries(registeredParts).map(([type, definition]) => [type, definition.spec])
) as Record<RegisteredPartType, PartSpec>;

export function isRegisteredPart(type: PartType): type is RegisteredPartType {
  return Object.hasOwn(registeredParts, type);
}

export function partModule(type: RegisteredPartType): PartModule;
export function partModule(type: PartType): PartModule | undefined;
export function partModule(type: PartType): PartModule | undefined {
  return isRegisteredPart(type) ? registeredParts[type] : undefined;
}

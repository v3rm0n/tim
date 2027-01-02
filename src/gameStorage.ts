import type { LevelDefinition } from './types/game';

export const COMPLETED_KEY = 'tim_completed_levels_v1';
export const RECORDS_KEY = 'tim_puzzle_records_v1';
export const CODE_UNLOCKS_KEY = 'tim_code_unlocks_v1';

export const CREATOR_KEY = 'tim_puzzle_creator';
export const SHARED_BUILD_PREFIX = 'tim_build_shared_';

export function draftKey(level?: LevelDefinition) {
  if (level?.act === 'custom') return SHARED_BUILD_PREFIX + level.slug;
  return `tim_build_${level?.id ?? 'sandbox'}`;
}

import type { LevelDefinition } from './types/game';

export const COMPLETED_KEY = 'tim_completed_levels_v1';
export const RECORDS_KEY = 'tim_puzzle_records_v1';
export const CODE_UNLOCKS_KEY = 'tim_code_unlocks_v1';

export function draftKey(level?: LevelDefinition) {
  return `tim_build_${level?.id ?? 'sandbox'}`;
}

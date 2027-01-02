import { CODE_UNLOCKS_KEY, COMPLETED_KEY, CREATOR_KEY, draftKey, RECORDS_KEY, SHARED_BUILD_PREFIX } from '../gameStorage';
import { ALL_LEVELS } from './campaignLevels';

export type PuzzleRecord = { parts: number; seconds: number };
export type PersonalBests = { parts: boolean; time: boolean };
type CampaignProgress = {
  completed: Set<number>;
  records: Map<number, PuzzleRecord>;
  codeUnlocks: Set<number>;
};

function readStorage(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readIds(key: string): Set<number> {
  const ids = readStorage(key);
  return new Set(Array.isArray(ids) ? ids.filter(Number.isSafeInteger) : []);
}

function isPuzzleRecord(value: unknown): value is PuzzleRecord {
  if (!value || typeof value !== 'object') return false;
  const { parts, seconds } = value as Partial<PuzzleRecord>;
  return typeof parts === 'number' && Number.isSafeInteger(parts) && parts >= 0 &&
    typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0;
}

export function loadCampaignProgress(): CampaignProgress {
  const completed = readIds(COMPLETED_KEY);
  const records = new Map<number, PuzzleRecord>();
  const savedRecords = readStorage(RECORDS_KEY);
  if (savedRecords && typeof savedRecords === 'object' && !Array.isArray(savedRecords)) {
    for (const [id, record] of Object.entries(savedRecords)) {
      const puzzle = Number(id);
      if (!Number.isSafeInteger(puzzle) || puzzle <= 0 || !isPuzzleRecord(record)) continue;
      completed.add(puzzle);
      records.set(puzzle, record);
    }
  }
  return { completed, records, codeUnlocks: readIds(CODE_UNLOCKS_KEY) };
}

export function resetGameState() {
  const progress: CampaignProgress = { completed: new Set(), records: new Map(), codeUnlocks: new Set() };
  // Only game saves belong to this reset. Keep audio and workshop preferences.
  const keys = [COMPLETED_KEY, RECORDS_KEY, CODE_UNLOCKS_KEY, CREATOR_KEY, draftKey(), ...ALL_LEVELS.map(draftKey)];
  try {
    keys.push(...Object.keys(localStorage).filter(key => key.startsWith(SHARED_BUILD_PREFIX)));
    for (const key of keys) localStorage.removeItem(key);
    return { progress, persisted: true };
  } catch {
    return { progress, persisted: false };
  }
}

export function unlockedLevelIds({ completed, codeUnlocks }: CampaignProgress): Set<number> {
  const unlocked = new Set<number>();
  for (const [index, level] of ALL_LEVELS.entries()) {
    // Older saves can have gaps. Each win opens its immediate successor in display order.
    if (index === 0 || completed.has(level.id) || completed.has(ALL_LEVELS[index - 1].id) || codeUnlocks.has(level.id)) {
      unlocked.add(level.id);
    }
  }
  return unlocked;
}

export function unlockByCode(progress: CampaignProgress, target: number | 'all'): CampaignProgress {
  const codeUnlocks = target === 'all'
    ? new Set(ALL_LEVELS.map(level => level.id))
    : new Set(progress.codeUnlocks).add(target);
  try {
    localStorage.setItem(CODE_UNLOCKS_KEY, JSON.stringify([...codeUnlocks]));
  } catch {
    // Codes also work for this session when browser storage is unavailable.
  }
  return { ...progress, codeUnlocks };
}

export function recordPuzzleResult(progress: CampaignProgress, id: number, run: PuzzleRecord) {
  const previous = progress.records.get(id);
  const bests: PersonalBests = {
    parts: !previous || run.parts < previous.parts,
    time: !previous || run.seconds < previous.seconds,
  };
  if (!bests.parts && !bests.time) return { progress, bests };

  const completed = new Set(progress.completed).add(id);
  const records = new Map(progress.records).set(id, {
    parts: Math.min(run.parts, previous?.parts ?? run.parts),
    seconds: Math.min(run.seconds, previous?.seconds ?? run.seconds),
  });
  try {
    localStorage.setItem(COMPLETED_KEY, JSON.stringify([...completed]));
    localStorage.setItem(RECORDS_KEY, JSON.stringify(Object.fromEntries(records)));
  } catch {
    // The records are still available for the open session.
  }
  return { progress: { ...progress, completed, records }, bests };
}

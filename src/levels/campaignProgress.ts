const COMPLETED_KEY = 'tim_completed_levels_v1';
const RECORDS_KEY = 'tim_puzzle_records_v1';

export type PuzzleRecord = { parts: number; seconds: number };
export type PersonalBests = { parts: boolean; time: boolean };
type CampaignProgress = { completed: Set<number>; records: Map<number, PuzzleRecord> };

function readStorage(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function isPuzzleRecord(value: unknown): value is PuzzleRecord {
  if (!value || typeof value !== 'object') return false;
  const { parts, seconds } = value as Partial<PuzzleRecord>;
  return typeof parts === 'number' && Number.isSafeInteger(parts) && parts >= 0 &&
    typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0;
}

export function loadCampaignProgress(): CampaignProgress {
  const old = readStorage(COMPLETED_KEY);
  const completed = new Set<number>(Array.isArray(old) ? old.filter(Number.isSafeInteger) : []);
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
  return { completed, records };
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
  return { progress: { completed, records }, bests };
}

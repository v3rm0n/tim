import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from './campaignLevels';
import { loadCampaignProgress, recordPuzzleResult, unlockByCode, unlockedLevelIds } from './campaignProgress';
import { decodeLevelCode, LEVEL_CODES } from './levelCodes';

const result = { parts: 2, seconds: 4.5 };

describe('Level access', () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('unlocks one puzzle per win through the entire display order, including challenges', () => {
    for (const [index, level] of ALL_LEVELS.entries()) {
      const progress = loadCampaignProgress();
      expect([...unlockedLevelIds(progress)]).toEqual(ALL_LEVELS.slice(0, index + 1).map(l => l.id));
      recordPuzzleResult(progress, level.id, result);
    }
    expect(loadCampaignProgress().completed.size).toBe(ALL_LEVELS.length);
  });

  it('keeps scattered old wins and their immediate successors playable', () => {
    localStorage.setItem('tim_completed_levels_v1', '[6,60]');
    localStorage.setItem('tim_puzzle_records_v1', '{"16":{"parts":4,"seconds":3}}');
    const progress = loadCampaignProgress();
    expect([...unlockedLevelIds(progress)]).toEqual([1, 6, 8, 60, 16, 17]);
    expect(progress.records.get(16)).toEqual({ parts: 4, seconds: 3 });
  });

  it('round-trips every level code and reserves the cheat for all levels', () => {
    for (const { id } of ALL_LEVELS) {
      const code = LEVEL_CODES[id];
      expect(code).toMatch(/^[A-Z]{5}$/);
      expect(decodeLevelCode(` ${code.toLowerCase()} `)).toBe(id);
    }
    expect(decodeLevelCode('IdDqD')).toBe('all');
    expect(decodeLevelCode('iddqdx')).toBeUndefined();
    expect(decodeLevelCode('')).toBeUndefined();
  });

  it('keeps code access separate from wins and bests, even after reloading or replaying', () => {
    const opened = unlockByCode(loadCampaignProgress(), 8);
    expect([...unlockedLevelIds(opened)]).toEqual([1, 8]);
    expect(opened.completed.size).toBe(0);
    expect(opened.records.size).toBe(0);
    const win = recordPuzzleResult(loadCampaignProgress(), 8, result);
    expect([...unlockedLevelIds(win.progress)]).toEqual([1, 8, 9]);
    const all = unlockByCode(win.progress, 'all');
    recordPuzzleResult(all, 8, result);
    const saved = loadCampaignProgress();
    expect(unlockedLevelIds(saved).size).toBe(ALL_LEVELS.length);
    expect([...saved.completed]).toEqual([8]);
    expect([...saved.records]).toEqual([[8, result]]);
  });

  it('falls back to session progress if storage is blocked', () => {
    vi.stubGlobal('localStorage', undefined);
    const opened = unlockByCode(loadCampaignProgress(), 16);
    const win = recordPuzzleResult(opened, 1, result);
    expect([...unlockedLevelIds(win.progress)]).toEqual([1, 2, 16]);
  });
});

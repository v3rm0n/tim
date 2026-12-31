import { describe, expect, it } from 'vitest';
import { CAMPAIGN_LEVELS } from '../levels/campaignLevels';
import { SANDBOX_EXAMPLES } from '../levels/sandboxExamples';
import { buildReducer, initialBuild } from './buildHistory';

describe('Build history', () => {
  it('records a drag and its inventory change as one edit', () => {
    const level = CAMPAIGN_LEVELS[0];
    const initial = initialBuild(level);
    const plank = level.solutionParts![0];
    let history = buildReducer(initial, { type: 'preview', change: ({ parts, inventory }) => ({
      parts: [...parts, plank],
      inventory: inventory.map(item => ({ ...item, count: item.count - 1 })),
    }) });
    for (const x of [400, 460, 520]) {
      history = buildReducer(history, { type: 'preview', change: ({ parts }) => ({
        parts: parts.map(p => p.id === plank.id ? { ...p, x } : p),
      }) });
    }
    expect(history.past).toHaveLength(0);
    const placed = buildReducer(history, { type: 'commit' });
    expect(placed.present.parts.at(-1)?.x).toEqual(520);
    expect(placed.present.inventory[0].count).toEqual(level.inventory[0].count - 1);
    const undone = buildReducer(placed, { type: 'undo' });
    expect(undone.present).toBe(initial.present);
    expect(undone.past).toHaveLength(0);
    expect(buildReducer(undone, { type: 'redo' }).present).toBe(placed.present);
  });

  it('restores links with the pieces and keeps redo through a cancelled or empty edit', () => {
    const { parts, links } = SANDBOX_EXAMPLES[0];
    const full = buildReducer(initialBuild(), { type: 'edit', change: () => ({ parts, links }) });
    const cleared = buildReducer(full, { type: 'edit', change: () => ({ parts: [], links: [] }) });
    const restored = buildReducer(cleared, { type: 'undo' });
    expect(restored.present).toEqual({ parts, links, inventory: [] });
    const preview = buildReducer(restored, { type: 'preview', change: () => ({ parts: parts.slice(1) }) });
    const cancelled = buildReducer(preview, { type: 'cancel' });
    expect(cancelled).toEqual(restored);
    expect(buildReducer(cancelled, { type: 'commit' })).toBe(cancelled);
    expect(buildReducer(cancelled, { type: 'redo' }).present).toBe(cleared.present);
    const disconnected = buildReducer(restored, { type: 'edit', change: () => ({ links: [] }) });
    expect(disconnected.future).toHaveLength(0);
    expect(buildReducer(disconnected, { type: 'undo' }).present).toBe(full.present);
  });
});

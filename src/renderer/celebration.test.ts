import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOARD_WIDTH, FRAME_THICKNESS } from '../types/game';
import { createCelebration, paperPose } from './celebration';

describe('Goal celebration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the paper visible through the results panel reveal and clears it before the burst ends', () => {
    const burst = createCelebration({ x: 300, y: 560 }, false);
    expect(burst.pieces.length).toBeGreaterThan(0);
    for (const p of burst.pieces) {
      expect(paperPose(p, 0).alpha).toBe(0);
      expect(paperPose(p, 0.52 - p.delay).alpha).toBe(1);
      expect(paperPose(p, 1.5).y).toBeGreaterThan(paperPose(p, 1.2).y);
      expect(paperPose(p, burst.duration - p.delay).alpha).toBe(0);
    }
  });

  it('fans out under the upper frame even at maximum launch speed', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    const burst = createCelebration({ x: 1040, y: 170 }, false);
    const offsets = burst.pieces.map(p => paperPose(p, 0.5));
    const xs = offsets.map(p => p.x);
    expect(Math.min(...xs)).toBeLessThan(-100);
    expect(Math.max(...xs)).toBeGreaterThan(100);
    expect(burst.x + Math.max(...xs)).toBeLessThan(BOARD_WIDTH - FRAME_THICKNESS);
    expect(burst.y + Math.min(...offsets.map(p => p.y))).toBeGreaterThan(FRAME_THICKNESS);
  });

  it('uses only a brief stationary highlight when reduced motion is requested', () => {
    const burst = createCelebration({ x: 960, y: 560 }, true);
    expect(burst.pieces).toHaveLength(0);
    expect(burst.duration).toBeLessThan(1);
  });
});

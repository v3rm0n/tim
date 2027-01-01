import { describe, expect, it } from 'vitest';
import { getLinkPortPos, selectionFrame, snapToGrid } from '../engine/geometry';
import { BOARD_HEIGHT, BOARD_WIDTH, FRAME_THICKNESS, PEG_SPACING } from '../types/game';
import { desktopGrid, holeX, holeY, laserMounts, nearestPegHole, shelfMount, titleGrid } from './pegGrid';

describe('Pegboard registration', () => {
  it.each([5, 9])('fits the concept grid across the board and a %i-column tray without moving the mounts', extra => {
    const width = BOARD_WIDTH + extra * PEG_SPACING;
    const height = width * BOARD_HEIGHT / BOARD_WIDTH;
    const top = height - BOARD_HEIGHT;
    const { holes, mounts } = desktopGrid(width, top);
    expect(holes.holeX).toHaveLength(46);
    expect(holes.holeY).toHaveLength(25);
    expect(holes.holeX[0] / width).toBeCloseTo(titleGrid.holeX[0] / BOARD_WIDTH);
    expect(holes.holeY[0] / height).toBeCloseTo(titleGrid.holeY[0] / BOARD_HEIGHT);
    expect(mounts).toEqual(desktopGrid(width, 0).mounts);
    for (const side of [-1, 1] as const) {
      const { hole } = shelfMount({ x: 520, y: 340 }, Math.PI / 12, 220, 9, side, 12, mounts);
      expect(holes.holeX).toContain(hole.x);
      expect(holes.holeY).toContain(hole.y + top);
    }
  });

  it('keeps the dial beside the upright selection as the plank rotates and changes length', () => {
    const p = { id: 'p', type: 'plank', x: 420, y: 330, angle: 0, flipped: false, locked: false } as const;
    for (const width of [60, 220, 520]) {
      const plank = { ...p, props: { width } };
      const flat = selectionFrame(plank);
      const upright = selectionFrame({ ...plank, angle: Math.PI / 2 });
      expect(flat.halfWidth).toBeCloseTo(upright.halfHeight);
      expect(flat.halfHeight).toBeCloseTo(upright.halfWidth);
      for (const angle of [0, Math.PI / 12, Math.PI / 4, Math.PI / 2, -Math.PI / 3]) {
        const { handle, halfWidth } = selectionFrame({ ...plank, angle });
        expect(handle.x).toBeGreaterThanOrEqual(p.x + halfWidth);
        expect(handle.y).toBe(p.y);
      }
      const nearTray = selectionFrame({ ...plank, x: 1020 });
      expect(nearTray.handle.x).toBeLessThanOrEqual(1020 - nearTray.halfWidth);
    }
  });

  it('keeps the existing build snap independent from the illustrated perforations', () => {
    expect([11, 34, 431].map((x) => snapToGrid(x))).toEqual([20, 40, 440]);
    for (const x of holeX)
      for (const y of holeY) {
        expect(nearestPegHole(x, y)).toEqual({ x, y });
      }
  });

  it('keeps the wire on the magnet bend when rotated or flipped', () => {
    const magnet = { id: 'm', type: 'magnet', x: 100, y: 200, locked: false } as const;
    for (const flipped of [true, false]) {
      for (const [angle, x, y] of [
        [0, 100, 221],
        [Math.PI / 2, 79, 200],
        [Math.PI, 100, 179],
      ]) {
        const port = getLinkPortPos({ ...magnet, angle, flipped }, 'wire');
        expect(port.x).toBeCloseTo(x);
        expect(port.y).toBeCloseTo(y);
      }
    }
  });

  it('clamps the hardware to actual holes inside the frame', () => {
    const first = nearestPegHole(-200, -200);
    const last = nearestPegHole(BOARD_WIDTH + 200, BOARD_HEIGHT + 200);
    expect(first).toEqual({ x: holeX[0], y: holeY[0] });
    expect(last).toEqual({ x: holeX[holeX.length - 1], y: holeY[holeY.length - 1] });
    expect(Math.min(first.x, first.y, BOARD_WIDTH - last.x, BOARD_HEIGHT - last.y)).toBeGreaterThan(
      FRAME_THICKNESS
    );
  });

  for (const clearance of [12, 15]) {
    it(`keeps both laser fasteners exposed near the frame with clearance ${clearance}`, () => {
      for (const center of [
        { x: 240, y: 500 },
        { x: 200, y: 200 },
        { x: 640, y: 660 },
        { x: 1220, y: 340 },
        { x: 49.2, y: 48 },
      ]) {
        for (let degrees = 0; degrees < 360; degrees += 15) {
          const angle = (degrees * Math.PI) / 180;
          const mounts = laserMounts(center, angle, clearance);
          expect(mounts).toHaveLength(2);
          expect(mounts[0].hole).not.toEqual(mounts[1].hole);
          for (const { hole } of mounts) {
            expect(holeX).toContain(hole.x);
            expect(holeY).toContain(hole.y);
            const depth = (hole.y - center.y) * Math.cos(angle) - (hole.x - center.x) * Math.sin(angle);
            expect(Math.abs(depth)).toBeGreaterThan(23);
          }
        }
      }
    });

    it(`registers both ${clearance === 12 ? 'dowels' : 'brackets'} on a freely positioned, rotated plank`, () => {
      const center = { x: 527.3, y: 312.4 };
      for (let degrees = 0; degrees < 360; degrees += 5) {
        const angle = (degrees * Math.PI) / 180;
        const c = Math.cos(angle),
          s = Math.sin(angle);
        const holes = new Set<string>();
        for (const side of [-1, 1] as const) {
          const { hole, anchor } = shelfMount(center, angle, 220, 9, side, clearance);
          holes.add([hole.x, hole.y].join(','));
          expect(holeX).toContain(hole.x);
          expect(holeY).toContain(hole.y);
          expect((hole.y - center.y) * c - (hole.x - center.x) * s).toBeGreaterThan(9);
          expect((anchor.y - center.y) * c - (anchor.x - center.x) * s).toBeCloseTo(6);
          expect(Math.abs((anchor.x - center.x) * c + (anchor.y - center.y) * s)).toBeLessThan(110);
        }
        expect(holes.size).toBe(2);
      }
    });
  }
});

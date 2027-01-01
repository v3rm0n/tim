import { beforeAll, expect, it } from 'vitest';
import { clampToBoard, findOverlapPoint } from '../engine/geometry';
import { PART_CATALOG } from '../engine/partCatalog';
import { initRapier, PhysicsSimulation } from '../engine/simulation';
import { BOARD_HEIGHT, BOARD_WIDTH, type LevelDefinition, type PartInstance } from '../types/game';
import { ALL_LEVELS } from './campaignLevels';

const directional = new Set(['fan', 'bellows', 'boxing_glove', 'chute', 'cat', 'mouse']);
const frames = 60 * 10;
const stride = 80;

function winsWithOnePart(level: LevelDefinition, part: PartInstance) {
  const sim = new PhysicsSimulation([...level.parts, part], level.links, level.objectives);
  try {
    for (let frame = 0; frame < frames && !sim.isWon(); frame++) sim.step();
    return sim.isWon();
  } finally {
    sim.destroy();
  }
}

beforeAll(initRapier);

for (const level of ALL_LEVELS) {
  if ((level.solutionParts?.length ?? 0) + (level.solutionLinks?.length ?? 0) < 2) continue;

  it(`${level.slug} has no one-part shortcut on the coarse grid`, async () => {
    const shortcuts: string[] = [];
    for (const item of level.inventory) {
      const spec = PART_CATALOG[item.type];
      const angles = !spec.rotatable ? [0] : spec.snapDegrees === 90
        ? [0, 90, 180, 270] : [-45, -30, -15, 0, 15, 30, 45];
      const flips = spec.flippable && directional.has(item.type) ? [false, true] : [false];
      for (let x = stride; x < BOARD_WIDTH; x += stride) {
        // Let the test worker report progress during long physics sweeps.
        await new Promise<void>(resolve => setTimeout(resolve, 0));
        for (let y = stride; y < BOARD_HEIGHT; y += stride) {
          for (const degrees of angles) {
            for (const flipped of flips) {
              const part: PartInstance = {
                id: 'shortcut-probe', type: item.type, x, y, angle: degrees * Math.PI / 180,
                flipped, locked: false, props: item.props,
              };
              const clamped = clampToBoard(part, level.act === 'bonus');
              if (clamped.x !== x || clamped.y !== y || findOverlapPoint(part, level.parts) ||
                findOverlapPoint({ ...part, angle: 0 }, level.parts)) continue;
              if (winsWithOnePart(level, part)) {
                shortcuts.push(`${item.type} at (${x}, ${y}), ${degrees}°${flipped ? ' flipped' : ''}`);
              }
            }
          }
        }
      }
    }
    expect(shortcuts).toEqual([]);
  }, 120_000);
}

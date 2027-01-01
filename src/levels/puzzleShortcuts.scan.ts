import { beforeAll, expect, it } from 'vitest';
import { clampToBoard, findOverlapPoint } from '../engine/geometry';
import { routeIds } from '../engine/linkTargets';
import { PART_CATALOG } from '../engine/partCatalog';
import { initRapier, PhysicsSimulation } from '../engine/simulation';
import { BOARD_HEIGHT, BOARD_WIDTH, PLACEMENT_STEP, type LevelDefinition, type PartInstance, type PartLink } from '../types/game';
import { ALL_LEVELS } from './campaignLevels';

const directional = new Set(['fan', 'bellows', 'boxing_glove', 'chute', 'cat', 'mouse']);
const frames = 60 * 10;
const stride = 80;

function wins(level: LevelDefinition, parts: PartInstance[], links: PartLink[] = []) {
  const sim = new PhysicsSimulation([...level.parts, ...parts], [...level.links, ...links], level.objectives);
  try {
    for (let frame = 0; frame < frames && !sim.isWon(); frame++) sim.step();
    return sim.isWon();
  } finally {
    sim.destroy();
  }
}

// Keep usable connections, including ropes rerouted over the remaining pulleys.
function survivingLinks(level: LevelDefinition, parts: PartInstance[]) {
  const ids = new Set([...level.parts, ...parts].map(p => p.id));
  return (level.solutionLinks ?? []).filter(l => ids.has(l.fromId) && ids.has(l.toId))
    .map(l => l.type !== 'rope' ? l : { ...l, viaId: undefined, viaIds: routeIds(l).filter(id => ids.has(id)) });
}

function* neighbors(part: PartInstance) {
  const spec = PART_CATALOG[part.type];
  for (const sign of [-1, 1]) {
    yield { ...part, x: part.x + sign * PLACEMENT_STEP };
    yield { ...part, y: part.y + sign * PLACEMENT_STEP };
    if (spec.rotatable) yield { ...part, angle: part.angle + sign * spec.snapDegrees * Math.PI / 180 };
  }
  if (spec.flippable) yield { ...part, flipped: !part.flipped };
}

beforeAll(initRapier);

for (const level of ALL_LEVELS) {
  const solution = level.solutionParts!;
  if (solution.length < 2) continue;

  it(`${level.slug} has no one-part shortcut on the coarse grid`, async () => {
    const shortcuts: string[] = [];
    for (const item of level.inventory) {
      const sample = solution.find(p => p.type === item.type)!;
      const links = survivingLinks(level, [sample]);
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
                id: sample.id, type: item.type, x, y, angle: degrees * Math.PI / 180,
                flipped, locked: false, props: item.props,
              };
              const clamped = clampToBoard(part, level.act === 'bonus');
              if (clamped.x !== x || clamped.y !== y || findOverlapPoint(part, level.parts) ||
                findOverlapPoint({ ...part, angle: 0 }, level.parts)) continue;
              if (wins(level, [part]) || (links.length && wins(level, [part], links))) {
                shortcuts.push(`${item.type} at (${x}, ${y}), ${degrees}°${flipped ? ' flipped' : ''}`);
              }
            }
          }
        }
      }
    }
    expect(shortcuts).toEqual([]);
  }, 120_000);

  it(`${level.slug} has no shortcut one edit away after removing a part`, async () => {
    const shortcuts: string[] = [];
    for (const removed of solution) {
      await new Promise<void>(resolve => setTimeout(resolve, 0));
      const rest = solution.filter(p => p !== removed);
      const links = survivingLinks(level, rest);
      const board = [...level.parts, ...rest];
      for (const part of rest) {
        for (const moved of neighbors(part)) {
          const { x, y } = clampToBoard(moved, level.act === 'bonus');
          if (x !== moved.x || y !== moved.y || findOverlapPoint(moved, board)) continue;
          if (wins(level, rest.map(p => p === part ? moved : p), links)) {
            const degrees = Math.round(moved.angle * 180 / Math.PI);
            shortcuts.push(`Without ${removed.id}, ${part.id} at (${x}, ${y}), ${degrees}°${moved.flipped ? ' flipped' : ''}`);
            break;
          }
        }
      }
    }
    expect(shortcuts).toEqual([]);
  }, 120_000);
}

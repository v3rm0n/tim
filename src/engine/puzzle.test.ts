import { beforeAll, expect, it } from 'vitest';
import { loose } from '../levels/builders';
import { SANDBOX_EXAMPLES } from '../levels/sandboxExamples';
import { workshopPorts } from './connectors';
import { checkPuzzle } from './checkPuzzle';
import { createPuzzle, puzzleIssue, readPuzzle, type PartRole } from './puzzle';
import { openPuzzleLink, puzzleLink } from './puzzleLink';
import { initRapier, PhysicsSimulation } from './simulation';

beforeAll(initRapier);

function draft(roles: Record<string, PartRole>) {
  return { title: 'Väike masin 🧩', hint: 'Use the belt.', roles: new Map(Object.entries(roles)) };
}
const wind = SANDBOX_EXAMPLES.find(example => example.name === 'Wind power')!;
const check = (puzzle: ReturnType<typeof createPuzzle>) => checkPuzzle(PhysicsSimulation, puzzle, new AbortController().signal);

it('checks and round-trips the playable puzzle without the answer or sandbox metadata', async () => {
  const author = structuredClone(wind);
  const ball = author.parts.find(p => p.type === 'steel_ball')!;
  ball.id = 'secret-answer';
  Object.assign(author.parts[0], { extra: 'private' });
  const snapshot = structuredClone(author);
  const result = createPuzzle(author, draft({ [ball.id]: 'tray', goal: 'filled', mill: 'powered' }));
  await check(result);
  expect(author).toEqual(snapshot);
  const { data, level } = result;
  expect(level.parts.every(p => p.locked)).toBe(true);
  expect(level.links).toHaveLength(1);
  expect(level.inventory).toEqual([{ type: 'steel_ball', count: 1 }]);
  expect(level.objectives).toMatchObject([{ kind: 'powered' }, { kind: 'filled' }]);
  expect(JSON.stringify(data)).not.toMatch(/secret-answer|private|460|solution/);
  const url = new URL(await puzzleLink(data, 'https://example.com/tim/?ignored=1#old'));
  expect(url.pathname).toBe('/tim/');
  expect(url.search).toBe('');
  expect(await openPuzzleLink(url.hash)).toEqual({ ...level, slug: url.hash.slice('#puzzle='.length) });
});

it('removes a rope that runs over a tray pulley, retaining unrelated connections', async () => {
  const board = SANDBOX_EXAMPLES.find(e => e.name === 'Night light')!;
  const puzzle = createPuzzle(board, draft({ guide: 'tray', target: 'rung' }));
  expect(puzzle.level.links.map(l => l.type)).toEqual(['power', 'belt']);
  const url = new URL(await puzzleLink(puzzle.data, 'https://example.com/'));
  expect((await openPuzzleLink(url.hash)).linkInventory).toEqual({ rope: 1 });
  expect(puzzle.solution.links.at(-1)).toMatchObject({ type: 'rope', viaIds: ['t0'] });
  await check(puzzle);
});

it('leaves shared inputs available to reconnect when a source goes into the tray', () => {
  const board = {
    parts: [loose('a', 'switch', 80, 80), loose('b', 'switch', 200, 80), loose('c', 'bell', 540, 80)],
    links: ['a', 'b'].map(id => ({ id, fromId: id, toId: 'c', type: 'wire' as const })),
  };
  const puzzle = createPuzzle(board, draft({ a: 'tray', c: 'rung' }));
  expect(puzzle.level.links).toEqual([]);
  expect(puzzle.level.linkInventory).toEqual({ wire: 2 });
  expect(puzzle.solution.links).toHaveLength(2);
  const ports = workshopPorts(puzzle.level);
  expect(ports(puzzle.level.inventory[0]).wire).toBe(true);
  expect(ports(puzzle.level.parts.find(p => p.type === 'bell')!).wire).toBe(true);
});

it('counts adjustable duplicates together and preserves distinct starting states', () => {
  const parts = [loose('goal', 'bell', 100, 100),
    loose('a', 'plank', 140, 180, { width: 240 }), loose('b', 'plank', 410, 180, { width: 120 }),
    loose('c', 'candle', 420, 100), loose('d', 'candle', 510, 100, { initiallyPowered: false })];
  const { level } = createPuzzle({ parts, links: [] }, draft({ goal: 'rung', a: 'tray', b: 'tray', c: 'tray', d: 'tray' }));
  expect(level.inventory).toMatchObject([{ type: 'plank', count: 2, props: { width: 120 } }, { type: 'candle', count: 1 },
    { type: 'candle', count: 1, props: { initiallyPowered: false } }]);
});

it('blocks incomplete, unsolved and self-solving puzzles', async () => {
  expect(puzzleIssue(wind.parts, draft({}))).toMatch(/goal/);
  expect(puzzleIssue(wind.parts, draft({ goal: 'filled' }))).toMatch(/tray/);
  const board = { parts: [loose('ball', 'steel_ball', 400, 200), loose('goal', 'bell', 400, 480),
    loose('extra', 'plank', 780, 360)], links: [] };
  await expect(check(createPuzzle(board, draft({ goal: 'rung', extra: 'tray' })))).rejects.toThrow('solves itself');
  board.parts[0].x = 180;
  await expect(check(createPuzzle(board, draft({ goal: 'rung', ball: 'tray' })))).rejects.toThrow('misses a goal');
});

it('rejects invalid roles, forged connections, unbounded inventory and damaged links', async () => {
  const { data } = createPuzzle(wind, draft({ ball: 'tray', goal: 'filled' }));
  for (const change of [
    { version: 2 }, { title: null }, { hint: 'x'.repeat(161) }, { goals: [] },
    { linkInventory: { rope: -1 } }, { linkInventory: { belt: 200 } }, { linkInventory: { plank: 1 } },
    { goals: [{ id: 'p0', kind: 'broken' }] }, { goals: [...data.goals, ...data.goals] },
    { goals: [{ id: 'gone', kind: 'filled' }] }, { links: [{ ...data.links[0], type: 'wire' }] },
    { inventory: [{ type: 'constructor', count: 1 }] }, { inventory: [{ type: 'plank', count: -1 }] },
    { inventory: [{ type: 'plank', count: 50000 }] }, { inventory: [{ type: 'plank', count: 1, props: { width: 0.1 } }] },
  ]) expect(() => readPuzzle({ ...data, ...change })).toThrow();
  for (const hash of ['#puzzle=!!', '#puzzle=1234', '#puzzle=' + 'A'.repeat(20000)]) {
    await expect(openPuzzleLink(hash)).rejects.toThrow();
  }
});

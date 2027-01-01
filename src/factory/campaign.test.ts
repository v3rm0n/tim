import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { initRapier } from '../engine/simulation';
import { FactorySimulation } from './factorySimulation';
import { FACTORY_LEVELS, levelWall, evaluateLevelProgress } from './levels';
import { ExactReplayRecorder } from './replay';
import {
  createCustomFamily,
  createEmptyBlueprint,
  loadCampaignSave,
  saveCampaignSave,
  resetCampaignSave,
} from './storage';
import { balances, CHASSIS, type CeilingFeeder } from './types';
beforeAll(initRapier);
const resources: { destroy(): void }[] = [];
function track<T extends { destroy(): void }>(sim: T) {
  resources.push(sim);
  return sim;
}
afterEach(() => {
  for (const sim of resources.splice(0)) sim.destroy();
  vi.unstubAllGlobals();
});

it.each(FACTORY_LEVELS)('solves $title with clean product streams', (level) => {
  const sim = track(new FactorySimulation(levelWall(level, level.referenceSolution)));
  expect(level.feeder.y).toBe(28);
  expect(level.catchers.every((b) => b.y === level.bounds.height - 90)).toBe(true);
  expect(evaluateLevelProgress(level, sim.getSnapshot()).completed).toBe(false);
  sim.step(5000);
  const snapshot = sim.getSnapshot();
  const progress = evaluateLevelProgress(level, snapshot);
  expect(progress.outputs).toHaveLength(level.id === 1 ? 1 : level.id === 2 ? 2 : 3);
  expect(progress.wrongTotal).toBe(0);
  expect(progress.completed).toBe(true);
  expect(snapshot.gutterCount).toBe(0);
  for (const c of snapshot.cabinets) expect(balances(c.ledger)).toBe(true);
  snapshot.caught.iron.rubber_husk = 1;
  expect(evaluateLevelProgress(level, snapshot)).toMatchObject({ wrongTotal: 1, completed: false });
});
const feeder: CeilingFeeder = { id: 'drop', x: 200, y: 28, feed: ['iron_nugget'], intervalTicks: 300 };
const blank = createEmptyBlueprint('pocket_6x6', 'Chute');
it('rolls loose iron down a birch ramp into an intake and balances the ledger', () => {
  const sim = track(
    new FactorySimulation({
      feeders: [feeder],
      cabinets: [{ id: 'chute', x: 210, y: 380, blueprint: blank }],
      ramps: [{ x: 200, y: 150, width: 160, height: 12, angle: 0.4 }],
      gutterY: 1200,
    }),
  );
  sim.step();
  expect(sim.getSnapshot().items[0].cabinetId).toBeUndefined();
  sim.step(130);
  const snap = sim.getSnapshot();
  expect(snap.items[0].cabinetId).toBe('chute');
  expect(snap.cabinets[0].ledger.iron_nugget).toMatchObject({ offered: 1, accepted: 1, final: 1 });
  expect(balances(snap.cabinets[0].ledger)).toBe(true);
});
it('reserves geode fragments and waits for mouth clearance', () => {
  const sim = track(
    new FactorySimulation({
      cabinets: [],
      feeders: [{ ...feeder, intervalTicks: 1, feed: ['raw_geode'] }],
      maxActiveItems: 7,
    }),
  );
  sim.step(10);
  expect(sim.getSnapshot()).toMatchObject({ activeItemCount: 1, reservedSlots: 2 });
  sim.step(60);
  expect(sim.getSnapshot()).toMatchObject({ activeItemCount: 2, reservedSlots: 4 });
});
it('holds a physical drop above a closed gate until the pressure plate clears', () => {
  const sim = track(
    new FactorySimulation({
      cabinets: [
        {
          id: 'gate',
          x: 0,
          y: 150,
          blueprint: {
            ...blank,
            fixtures: [
              { id: 'plate', kind: 'pressure_switch', x: 80, y: 450, width: 100, height: 60 },
              { id: 'gate', signal: 'plate', kind: 'input_gate', x: 200, y: 10, width: 84, height: 12 },
            ],
          },
        },
      ],
      feeders: [feeder],
    }),
  );
  sim.seedItem('gate', 'rubber_husk', { x: 80, y: 464 });
  sim.step(80);
  expect(sim.getSnapshot().cabinets[0].ledger.iron_nugget.accepted).toBe(0);
  sim.drainCabinetToRecoveryTray('gate');
  sim.step(40);
  expect(sim.getSnapshot().cabinets[0].ledger.iron_nugget.accepted).toBe(1);
});
it('blocks iron on the closed lid then releases it into the basket', () => {
  const sim = track(
    new FactorySimulation({
      cabinets: [],
      feeders: [feeder],
      catchers: [
        { id: 'iron', x: 200, y: 300, width: 150, height: 100, shutterPeriod: 120, shutterDuration: 90 },
      ],
    }),
  );
  sim.step(110);
  expect(sim.getSnapshot()).toMatchObject({
    catcherShutters: { iron: true },
    activeItemCount: 1,
    caught: {},
  });
  expect(sim.getSnapshot().items[0].y).toBeLessThan(250);
  sim.step(30);
  expect(sim.getSnapshot()).toMatchObject({
    catcherShutters: { iron: false },
    activeItemCount: 0,
    caught: { iron: { iron_nugget: 1 } },
  });
});
it('replays live edits, including loaded belts, shutters, and cabinet recovery', () => {
  const level = FACTORY_LEVELS[4];
  const rec = track(new ExactReplayRecorder(levelWall(level, level.referenceSolution)));
  rec.step(315);
  const copy = track(rec.simulation.fork());
  rec.step(70);
  copy.step(70);
  expect(copy.stateHash()).toBe(rec.simulation.stateHash());
  rec.command({ cmd: 'move_cabinet', cabinetId: 'sort', x: 50, y: 80 });
  expect(rec.simulation.getSnapshot().recoveryTray.length).toBeGreaterThan(0);
  rec.command({ cmd: 'remove_conveyor', index: 0 });
  rec.command({
    cmd: 'add_conveyor',
    conveyor: { x: 1160, y: 650, width: 300, height: 12, angle: 0.15, loadTorque: 12 },
  });
  rec.command({ cmd: 'remove_cabinet', cabinetId: 'mill' });
  expect(rec.simulation.actualRPM).toBe(30);
  rec.step(170);
  const hash = rec.simulation.stateHash();
  rec.seek(305);
  expect(rec.seek(555).stateHash()).toBe(hash);
  expect(rec.simulation.getWallConfig().cabinets.map((c) => c.id)).toEqual(['sort']);
});
it('keeps a custom family across levels, with versioned layouts and progress', () => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key),
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  });
  const save = loadCampaignSave();
  const entry = createCustomFamily(save.library, 'My chute', blank, {});
  const placement = { id: 'a', x: 60, y: 160, familyId: entry.familyId, version: entry.version };
  save.levelLayouts[1] = { cabinets: [placement], ramps: [], conveyors: [] };
  save.completedLevelIds.push(1);
  expect(saveCampaignSave(save)).toBe(true);
  const next = loadCampaignSave();
  expect(next).toEqual(save);
  const version = next.library[entry.familyId][0];
  expect(Object.isFrozen(version.blueprint)).toBe(true);
  const sim = track(
    new FactorySimulation(
      levelWall(FACTORY_LEVELS[1], { cabinets: [{ ...placement, blueprint: version.blueprint }] }),
    ),
  );
  expect(sim.getSnapshot().cabinets[0].blueprint.name).toBe('My chute');
  resetCampaignSave();
  expect(loadCampaignSave().library[entry.familyId]).toBeUndefined();
  const key = 'tim-factory-campaign-v1';
  for (const raw of ['{', 'null', '{"library":{"bad":[{}]},"levelLayouts":{},"completedLevelIds":[-1]}']) {
    data.set(key, raw);
    expect(loadCampaignSave().completedLevelIds).toEqual([]);
  }
});
it('makes valid empty cabinets and works without storage', () => {
  vi.stubGlobal('localStorage', undefined);
  expect(saveCampaignSave(loadCampaignSave())).toBe(false);
  for (const chassis of Object.keys(CHASSIS) as (keyof typeof CHASSIS)[]) {
    const sim = track(new FactorySimulation(createEmptyBlueprint(chassis, 'Empty')));
    expect(sim.offer('bench', 'iron_nugget')).toBe(true);
    sim.step(160);
    expect(sim.getSnapshot().cabinets[0].ledger.iron_nugget.delivered).toBe(1);
  }
});

it('checks new obstacles at the nozzle before spawning', () => {
  const sim = track(new FactorySimulation({ cabinets: [], feeders: [{ ...feeder, intervalTicks: 1 }] }));
  sim.addRamp({ x: 200, y: 32, width: 80, height: 12 });
  sim.step();
  expect(sim.getSnapshot().activeItemCount).toBe(0);
  sim.removeRamp(0);
  sim.step();
  expect(sim.getSnapshot().activeItemCount).toBe(1);
});
it('drives an uphill conveyor at the available shaft speed', () => {
  const sim = track(new FactorySimulation({ cabinets: [], feeders: [feeder], supplyTorque: 1 }));
  sim.addConveyor({ x: 250, y: 180, width: 400, height: 12, angle: -0.15, strength: 180, loadTorque: 2 });
  sim.step(110);
  const slow = sim.getSnapshot().items[0];
  expect(slow.x).toBeGreaterThan(250);
  sim.supplyTorque = 2;
  sim.step(30);
  const fast = sim.getSnapshot().items[0];
  expect(fast.x - slow.x).toBeGreaterThan(75);
  expect(fast.y).toBeLessThan(slow.y);
});

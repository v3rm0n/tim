import { afterEach, beforeAll, describe, it, expect } from 'vitest';
import { initRapier } from '../engine/simulation';
import { FactorySimulation } from './factorySimulation';
import {
  MILESTONE_0_PLAYABLE_WALL,
  SLOT_ANCHORS,
  ScenarioTracker,
  createMilestone0Scenario,
} from './scenario';
import { MAG_SORTER_BENCH, MILESTONE_0_WALL, STALL_SAFE_SORTER_BENCH, RUBBER_KILN_BENCH } from './presets';
import { ExactReplayRecorder } from './replay';
import { balances, type FactoryWall, type CabinetBlueprint } from './types';
import {
  computeStampCost,
  canAfford,
  applyCostDelta,
  createInitialLibrary,
  publishVersion,
  portCompatible,
  previewRetrofit,
  executeRetrofit,
  STARTING_STOCK,
  type WorkshopStock,
} from './blueprints';

beforeAll(initRapier);
const resources: { destroy(): void }[] = [];
function track<T extends { destroy(): void }>(resource: T) {
  resources.push(resource);
  return resource;
}
afterEach(() => {
  for (const r of resources.splice(0)) r.destroy();
});
const duplicate = { id: 'sort-b', ...SLOT_ANCHORS['sort-b'], blueprint: MAG_SORTER_BENCH };
const ramp = { x: 200, y: 800, width: 300, height: 14 };
function upgrade() {
  const bp = structuredClone(MAG_SORTER_BENCH);
  bp.fixtures.push({ ...RUBBER_KILN_BENCH.fixtures[0], kind: 'cam_hammer', loadTorque: 2, width: 50 });
  return bp;
}
describe('Workshop', () => {
  it('publishes detached frozen versions, including certification and nested geometry', () => {
    const lib = createInitialLibrary();
    const first = lib.sorter[0];
    const bp = upgrade();
    const brass = { passed: true, testedRatePerMin: 18, yieldPct: 100, balanced: true };
    const second = publishVersion(lib, 'sorter', bp, { brass });
    bp.fixtures[0].x = 0;
    brass.passed = false;
    expect(second.brass?.passed).toBe(true);
    expect(second.blueprint.fixtures[0].x).not.toBe(0);
    expect(() => {
      second.blueprint.ports[0].width = 0;
    }).toThrow();
    expect(lib.sorter.map((v) => v.version)).toEqual([1, 2]);
    expect(first.blueprint).toEqual(MAG_SORTER_BENCH);
    expect(second.stampCost.iron_nugget).toBe(first.stampCost.iron_nugget! + 1);
    expect(canAfford(STARTING_STOCK, first.stampCost)).toBe(true);
    expect(computeStampCost({ ...bp, chassis: 'grand_12x10' }).iron_nugget).toBeGreaterThan(
      second.stampCost.iron_nugget!,
    );
  });
  it('reserves and refunds atomically, including mixed costs', () => {
    const stock = { iron_nugget: 10, raw_crystal: 2 };
    expect(applyCostDelta(stock, { iron_nugget: -3, raw_crystal: 3 })).toBe(false);
    expect(stock).toEqual({ iron_nugget: 10, raw_crystal: 2 });
    expect(applyCostDelta(stock, { iron_nugget: 4, raw_crystal: -1 })).toBe(true);
    expect(stock).toEqual({ iron_nugget: 6, raw_crystal: 3 });
    expect(applyCostDelta(stock, { iron_nugget: -4, raw_crystal: 1 })).toBe(true);
    expect(stock).toEqual({ iron_nugget: 10, raw_crystal: 2 });
    expect(canAfford(stock, { iron_nugget: NaN })).toBe(false);
  });
  it('compares port geometry independently of port order', () => {
    const bp = structuredClone(MAG_SORTER_BENCH);
    bp.ports.reverse();
    expect(portCompatible(bp, MAG_SORTER_BENCH)).toBe(true);
    for (const change of [
      { side: 'right' },
      { width: 40 },
      { id: 'moved' },
      { kind: 'relief_throat' },
      { slotCell: 1 },
    ]) {
      const other = structuredClone(bp);
      Object.assign(other.ports[0], change);
      expect(portCompatible(bp, other)).toBe(false);
    }
    expect(portCompatible(bp, { ...bp, chassis: 'grand_12x10' })).toBe(false);
    expect(portCompatible(bp, STALL_SAFE_SORTER_BENCH)).toBe(false);
  });
  it('reserves before draining, selects one canary, swaps the batch once and flags reroutes', () => {
    const lib = createInitialLibrary();
    const old = lib.sorter[0];
    const reroute = publishVersion(lib, 'sorter', STALL_SAFE_SORTER_BENCH);
    const next = publishVersion(lib, 'sorter', upgrade());
    const installed = { a: old, b: old, c: reroute, d: old };
    const sim = track(
      new FactorySimulation({
        cabinets: Object.entries(installed).map(([id, v], i) => ({
          id,
          x: i * 900,
          y: 0,
          blueprint: v.blueprint,
        })),
      }),
    );
    sim.seedItem('b', 'rubber_husk', { x: 120, y: 150 });
    sim.seedItem('c', 'iron_nugget', { x: 120, y: 150 });
    const plan = previewRetrofit(sim.getSnapshot(), installed, next);
    expect(plan.counts).toEqual({ compatible: 2, awaitingDrain: 1, requiresReroute: 1 });
    expect(plan.costDelta).toEqual({ iron_nugget: 3 });
    expect(plan.torqueDelta).toBe(6);
    const stock = { iron_nugget: 2 };
    const hash = sim.stateHash();
    expect(executeRetrofit(sim, installed, next, stock).applied).toBe(false);
    expect(sim.stateHash()).toBe(hash);
    expect(stock.iron_nugget).toBe(2);
    expect(executeRetrofit(sim, installed, next, stock, 'canary', 'd').swaps.map((s) => s.id)).toEqual(['d']);
    expect(installed.d).toBe(next);
    expect(installed.a).toBe(old);
    expect(stock.iron_nugget).toBe(1);
    stock.iron_nugget++;
    expect(executeRetrofit(sim, installed, next, stock).swaps.map((s) => s.id)).toEqual(['a', 'b']);
    expect(stock.iron_nugget).toBe(0);
    expect(sim.loadTorque).toBe(6);
    const snapshot = sim.getSnapshot();
    expect(snapshot.recoveryTray).toEqual([{ id: 1, kind: 'rubber_husk', heatSec: 0 }]);
    expect(snapshot.items[0].cabinetId).toBe('c');
    expect(installed.c).toBe(reroute);
    expect(snapshot.cabinets.every((c) => balances(c.ledger))).toBe(true);
    expect(executeRetrofit(sim, installed, next, stock).applied).toBe(false);
    expect(sim.getSnapshot().recoveryTray).toHaveLength(1);
    expect(executeRetrofit(sim, installed, old, stock).applied).toBe(true);
    expect(stock.iron_nugget).toBe(3);
  });
});
describe('Live wall', () => {
  it('preserves active bodies, ledger, shutter and shaft load across geometry edits', () => {
    const sim = track(new FactorySimulation(MILESTONE_0_PLAYABLE_WALL));
    sim.step(25);
    sim.setShutter('sort-a', 'iron', true);
    const items = sim.getSnapshot().items;
    sim.addCabinet(duplicate);
    expect(() => sim.addCabinet(duplicate)).toThrow();
    const index = sim.addRamp(ramp);
    expect(sim.getSnapshot().ramps[index]).toEqual(ramp);
    sim.removeRamp(index);
    expect(() => sim.removeRamp(index)).toThrow();
    sim.replaceCabinet('sort-a', upgrade());
    expect(sim.getSnapshot().items).toEqual(items);
    expect(sim.getSnapshot().cabinets[0].shutters.iron).toBe(true);
    expect(sim.loadTorque).toBe(8);
    sim.replaceCabinet('sort-a', MAG_SORTER_BENCH);
    sim.setShutter('sort-a', 'iron', false);
    sim.step(500);
    expect(sim.getSnapshot().caught['iron-a'].iron_nugget).toBeGreaterThan(0);
    expect(sim.loadTorque).toBe(6);
    expect(sim.getSnapshot().cabinets.every((c) => balances(c.ledger))).toBe(true);
  });
  it('distinguishes actual floor losses from manual drains', () => {
    const bp: CabinetBlueprint = { ...MAG_SORTER_BENCH, fixtures: [] };
    const sim = track(
      new FactorySimulation({ cabinets: [{ id: 'a', x: 0, y: 0, blueprint: bp }], gutterY: 600 }),
    );
    sim.offer('a', 'rubber_husk');
    sim.step(150);
    sim.offer('a', 'iron_nugget');
    sim.drainCabinetToRecoveryTray('a');
    expect(sim.getSnapshot().gutterCount).toBe(1);
    expect(sim.getSnapshot().recoveryTray).toHaveLength(2);
  });
});
function counters(tick: number, iron = 0, crystals = 0, rubber = 0, gutterCount = 0) {
  return {
    tick,
    gutterCount,
    caught: {
      'iron-a': { iron_nugget: iron, raw_crystal: 100 },
      crystal: { raw_crystal: crystals },
      rubber: { cured_rubber: rubber },
    },
  };
}
describe('Section 11', () => {
  it('uses the entire rolling denominator, credits stock once and expires the left boundary', () => {
    const tracker = new ScenarioTracker();
    const stock: WorkshopStock = {};
    const start = counters(60, 4, 2, 1, 3);
    tracker.update(start, stock);
    const s = tracker.update(start, stock);
    expect(stock).toEqual({ iron_nugget: 4, raw_crystal: 2, cured_rubber: 1 });
    expect(s.rates).toEqual({ iron_nugget: 2, raw_crystal: 1, cured_rubber: 0.5 });
    expect(s.recirculationRatePerMin).toBe(1.5);
    expect(tracker.update({ ...start, tick: 7259 }).rates.iron_nugget).toBe(2);
    expect(tracker.update({ ...start, tick: 7260 }).rates.iron_nugget).toBe(0);
  });
  it('requires ten minutes per opening phase and three full shutter cycles for the final quota', () => {
    const tracker = new ScenarioTracker();
    expect(tracker.update(counters(35999, 24, 12)).phase).toBe(1);
    const second = tracker.update(counters(36000, 24, 12));
    expect(second.phase).toBe(2);
    expect(second.spawners.map((s) => s.intervalTicks)).toEqual([200, 300, 200]);
    expect(second.spawners[2].offset).toBe(36100);
    expect(tracker.update(counters(72000, 72, 36)).secondsUntilToggle).toBe(25);
    expect(tracker.update(counters(73499, 72, 36)).shutterClosed).toBe(false);
    expect(tracker.update(counters(73500, 72, 36)).secondsUntilToggle).toBe(15);
    expect(tracker.update(counters(74399, 72, 36)).shutterClosed).toBe(true);
    expect(tracker.update(counters(74400, 72, 36)).shutterClosed).toBe(false);
    expect(tracker.update(counters(79199, 120, 60, 20)).phase).toBe(3);
    expect(tracker.update(counters(79200, 120, 60, 20)).phase).toBe('complete');
  });
  it('runs real mixed supply, stalls without B and completes with a duplicate and cycling shutters', () => {
    const { wall, tracker } = createMilestone0Scenario({ fastMode: true });
    expect(wall.spawners?.some((s) => s.cabinetId === 'sort-b')).toBe(false);
    const sim = track(new FactorySimulation(wall));
    const stock: WorkshopStock = {};
    for (let i = 0; i < 3600; i++) tracker.step(sim, stock);
    expect(tracker.phase).toBe(2);
    expect(stock.iron_nugget).toBe(12);
    sim.addCabinet(duplicate);
    let sawClosure = false;
    for (let i = 0; i < 15000 && tracker.phase !== 'complete'; i++) {
      const s = tracker.step(sim, stock);
      if (s.shutterClosed && !sawClosure) {
        const cabinets = sim.getSnapshot().cabinets;
        expect(cabinets.find((c) => c.id === 'crusher')?.shutters).toEqual({ crystal: true, slag: false });
        expect(cabinets.find((c) => c.id === 'sort-b')?.shutters).toEqual({ iron: true, rubber: false });
        sawClosure = true;
      }
    }
    expect(sim.getSnapshot().caught.rubber.carbon_charge).toBeUndefined();
    expect(sawClosure).toBe(true);
    expect(tracker.phase).toBe('complete');
    expect(tracker.status().progress).toBe(1);
    expect(sim.getSnapshot().cabinets.every((c) => balances(c.ledger))).toBe(true);
  });
});
describe('Verification gate 2', () => {
  it('matches every hash after seeking into a rolling window with contact, load, shutter and geometry changes', () => {
    const wall: FactoryWall = { ...MILESTONE_0_WALL, closures: [] };
    const r = track(new ExactReplayRecorder(wall, 600));
    const hashes = new Map<number, string>();
    for (let t = 0; t <= 1000; t++) {
      if (t === 500 || t === 740)
        r.command({ cmd: 'shutter', cabinetId: 'sort-a', portId: 'iron', closed: t === 500 });
      if (t === 600) r.command({ cmd: 'torque', supplyTorque: 3 });
      if (t === 625) r.command({ cmd: 'add_ramp', ramp });
      if (t === 640) r.command({ cmd: 'remove_ramp', index: 3 });
      if (t === 675) r.command({ cmd: 'drain', cabinetId: 'sort-a' });
      if (t === 725)
        r.command({ cmd: 'replace_cabinet', cabinetId: 'sort-b', blueprint: STALL_SAFE_SORTER_BENCH });
      if (t === 875) r.command({ cmd: 'add_cabinet', cabinet: { ...duplicate, id: 'test', x: 3000 } });
      if (t >= 400) hashes.set(t, r.simulation.stateHash());
      if (t < 1000) r.step();
    }
    expect(() => r.seek(399)).toThrow();
    expect(() => r.seek(1001)).toThrow();
    for (const tick of [900, 600, 400]) expect(r.seek(tick).stateHash()).toBe(hashes.get(tick));
    for (let t = 400; t <= 1000; t++) {
      expect(r.simulation.stateHash(), String(t)).toBe(hashes.get(t));
      if (t < 1000) r.step();
    }
    r.seek(500);
    r.command({ cmd: 'torque', supplyTorque: 1 });
    expect(r.latestTick).toBe(500);
    expect(() => r.seek(399)).toThrow();
    r.step(200);
    expect(r.simulation.supplyTorque).toBe(1);
    expect(r.simulation.stateHash()).not.toBe(hashes.get(700));
  });
});
it('sustains the full 10 + 10 + 2 minute scenario at nominal shaft speed', () => {
  const { wall, tracker } = createMilestone0Scenario();
  const sim = track(new FactorySimulation(wall));
  for (let t = 0; t < 84000 && tracker.phase !== 'complete'; t++) {
    const before = tracker.phase;
    tracker.step(sim);
    if (before === 1 && tracker.phase === 2) sim.addCabinet(duplicate);
  }
  expect(tracker.phase).toBe('complete');
  expect(sim.getSnapshot().caught.rubber.carbon_charge).toBeUndefined();
  expect(sim.getSnapshot().gutterCount).toBe(0);
}, 15000);
it('replays phase changes and occupied retrofits between checkpoints', () => {
  const { wall, tracker } = createMilestone0Scenario({ fastMode: true });
  const recorder = track(new ExactReplayRecorder(wall));
  const lib = createInitialLibrary();
  const installed = { 'sort-a': lib.sorter[0] };
  const next = publishVersion(lib, 'sorter', { ...MAG_SORTER_BENCH, name: 'Revised' });
  for (let t = 0; t < 1810; t++) tracker.step(recorder);
  const result = executeRetrofit(recorder, installed, next, {});
  expect(result.counts.awaitingDrain).toBe(1);
  expect(recorder.simulation.getSnapshot().recoveryTray).toHaveLength(1);
  const hash = recorder.step(60).stateHash();
  recorder.seek(1780);
  expect(recorder.step(90).stateHash()).toBe(hash);
});

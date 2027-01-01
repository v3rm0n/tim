import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { initRapier } from '../engine/simulation';
import { fixtureFits, flushAligned, portBox, wallSegments } from './chassisGeometry';
import { runBenchFailureProfile, runBrassCertification, runGoldCertification } from './certification';
import { FactorySimulation } from './factorySimulation';
import {
  GEODE_CRUSHER_CHIMNEY,
  MAG_SORTER_BENCH,
  MAG_SORTER_POCKET,
  MILESTONE_0_WALL,
  RUBBER_KILN_BENCH,
  STALL_SAFE_SORTER_BENCH,
} from './presets';
import { balances, CHASSIS, MATERIALS, type CabinetBlueprint, type FactoryWall } from './types';

beforeAll(initRapier);
const simulations: FactorySimulation[] = [];
function create(source: FactoryWall | CabinetBlueprint) {
  const sim = new FactorySimulation(source);
  simulations.push(sim);
  return sim;
}
afterEach(() => {
  for (const sim of simulations.splice(0)) sim.destroy();
});

describe('oak frame and material throats', () => {
  it('fits all five layouts with the same 80-unit pitch', () => {
    expect(CHASSIS.pocket_6x6).toMatchObject({ width: 480, height: 480 });
    expect(CHASSIS.bench_10x6).toMatchObject({ width: 800, height: 480 });
    expect(CHASSIS.chimney_6x12).toMatchObject({ width: 480, height: 960 });
    expect(CHASSIS.grand_12x10).toMatchObject({ width: 960, height: 800 });
    for (const bp of [
      MAG_SORTER_POCKET,
      MAG_SORTER_BENCH,
      STALL_SAFE_SORTER_BENCH,
      GEODE_CRUSHER_CHIMNEY,
      RUBBER_KILN_BENCH,
    ]) {
      for (const f of bp.fixtures) expect(fixtureFits(bp, f), f.id).toBe(true);
      expect(wallSegments(bp)).toEqual(wallSegments({ ...bp, ports: [...bp.ports].reverse() }));
    }
    expect(fixtureFits(MAG_SORTER_POCKET, { x: 10, y: 30, width: 20, height: 60, angle: 0.5 })).toBe(false);
  });

  it('keeps lenses and axles solid and couples aligned frames through real openings', () => {
    const bp = structuredClone(MAG_SORTER_BENCH);
    const [input, rubber] = bp.ports;
    expect(portBox(bp, input)).toEqual({ x: 360, y: -12, width: 72, height: 24 });
    bp.ports.push(
      { ...input, kind: 'optical_lens', slotCell: 1, id: 'glass' },
      { ...input, kind: 'through_axle', slotCell: 2, id: 'shaft' },
    );
    expect(wallSegments(bp)).toEqual(wallSegments(MAG_SORTER_BENCH));
    const a = { x: 0, y: 0, id: 'a', blueprint: bp },
      b = { ...a, id: 'b', y: 528 };
    expect(flushAligned(a, rubber, b, input)).toBe(true);
    expect(flushAligned(a, rubber, { ...b, x: 1 }, input)).toBe(false);
    const s = create({ cabinets: [a, b] });
    s.offer('a', 'rubber_husk');
    const id = s.getSnapshot().items[0].id;
    s.step(80);
    expect(s.getSnapshot().items[0]).toMatchObject({ id, cabinetId: 'b' });
    expect(s.getSnapshot().cabinets[1].ledger.rubber_husk.accepted).toBe(1);
  });

  it.each(['fan', 'magnet'] as const)('shields an adjacent cabinet from a %s', (kind) => {
    const bp: CabinetBlueprint = { ...MAG_SORTER_POCKET, ports: [], fixtures: [] };
    const field = { id: 'field', kind, x: 460, y: 160, width: 400, height: 320, strength: 900 };
    const s = create({
      cabinets: [
        { id: 'a', x: 0, y: 0, blueprint: { ...bp, fixtures: [field] } },
        { id: 'b', x: 528, y: 0, blueprint: bp },
      ],
    });
    s.seedItem('a', 'iron_nugget', { x: 360, y: 100 });
    s.seedItem('b', 'iron_nugget', { x: 40, y: 100 });
    s.step(18);
    const [inside, outside] = s.getSnapshot().items;
    expect(inside.x).toBeGreaterThan(380);
    expect(outside.x).toBeCloseTo(568, 3);
  });
});

describe('certification and recovery', () => {
  it.each([MAG_SORTER_BENCH, MAG_SORTER_POCKET])('awards Brass to $name', (bp) => {
    const r = runBrassCertification(bp);
    expect(r.passed).toBe(true);
    expect(r.productiveYield).toBe(1);
    expect(r.testedPerMinute).toBeGreaterThan(50);
    expect(balances(r.ledger)).toBe(true);
    for (const kind of bp.feed) {
      expect(r.ledger[kind].accepted).toBeGreaterThan(10);
      expect(r.ledger[kind].delivered).toBe(r.ledger[kind].offered);
    }
    for (const d of r.deliveries) expect(d.portId).toBe(d.kind === 'iron_nugget' ? 'iron' : 'rubber');
  });

  it('accepts 40-unit Pocket throats and refuses an undersized inlet', () => {
    const bp = structuredClone(MAG_SORTER_POCKET);
    for (const p of bp.ports) p.width = 40;
    expect(runBrassCertification(bp).passed).toBe(true);
    bp.ports[0].width = 30;
    const r = runBrassCertification(bp);
    expect(r.ledger.rubber_husk.accepted).toBe(0);
    expect(r.passed).toBe(false);
  });

  it('fails perfectly balanced wrong-port output and a missed recovery deadline', () => {
    const bp = structuredClone(MAG_SORTER_BENCH);
    bp.fixtures = bp.fixtures.filter((f) => f.kind !== 'magnet');
    const r = runBrassCertification(bp);
    expect(r.conserved).toBe(true);
    expect(r.wrong).toBeGreaterThan(0);
    expect(r.passed).toBe(false);
    expect(runGoldCertification(STALL_SAFE_SORTER_BENCH, { recoverySec: 0.1 }).passed).toBe(false);
  });

  it('earns Gold through individual and combined closures and clears all backlogs', () => {
    const r = runGoldCertification(STALL_SAFE_SORTER_BENCH);
    expect(r.control.passed).toBe(true);
    expect(r.individual.map((t) => t.passed)).toEqual([true, true]);
    expect(r.gateClosedTicks).toBeGreaterThan(0);
    expect(r.passed).toBe(true);
    expect(r.recoveries).toHaveLength(3);
    for (const recovery of r.recoveries) expect(recovery.elapsed).toBeLessThanOrEqual(300);
    expect(r.productiveYield).toBeGreaterThanOrEqual(0.85);
    expect(r.pilots).toContain('blocked');
    expect(r.snapshot.activeItemCount).toBe(0);
    expect(balances(r.ledger)).toBe(true);
  });

  it('stays blocked while the gate is pressed and restarts without a reset', () => {
    const s = create(STALL_SAFE_SORTER_BENCH);
    const status = () => s.getSnapshot().cabinets[0];
    const gate = () => status().fixtures.find((f) => f.kind === 'input_gate')!;
    expect(status().pilot).toBe('starved');
    s.setShutter('bench', 'rubber', true);
    for (let i = 0; i < 5; i++) {
      s.offer('bench', 'rubber_husk');
      s.step(120);
    }
    expect(gate().active).toBe(true);
    expect(gate().x).toBeCloseTo(360);
    expect(s.offer('bench', 'iron_nugget')).toBe(false);
    expect(status().pilot).toBe('blocked');
    s.setShutter('bench', 'rubber', false);
    s.step(120);
    expect(gate().active).toBe(false);
    expect(s.offer('bench', 'iron_nugget')).toBe(true);
    s.step(120);
    expect(status().ledger.iron_nugget.delivered).toBe(1);
    expect(balances(status().ledger)).toBe(true);
  });

  it('reports relief above blockage when stock exits the spill throat', () => {
    const s = create(STALL_SAFE_SORTER_BENCH);
    s.setShutter('bench', 'iron', true);
    s.seedItem('bench', 'rubber_husk', { x: 760, y: 462 });
    s.step(24);
    expect(s.getSnapshot().cabinets[0].pilot).toBe('relieving');
  });

  it('replays captured RPM, shutters and arrivals deterministically against a revision', () => {
    const s = create(MAG_SORTER_BENCH);
    s.offer('bench', 'iron_nugget');
    s.setShutter('bench', 'iron', true);
    s.step(120);
    s.baseRPM = 30;
    s.offer('bench', 'rubber_husk');
    s.step(90);
    s.setShutter('bench', 'iron', false);
    s.step(120);
    const profile = s.captureFailureProfile('bench');
    expect(runBenchFailureProfile(MAG_SORTER_BENCH, profile).snapshot).toEqual(s.getSnapshot());
    const replay = () => runBenchFailureProfile(STALL_SAFE_SORTER_BENCH, profile);
    expect(replay().snapshot).toEqual(replay().snapshot);
    expect(replay().ledger.rubber_husk.offered).toBe(1);
  });
});

describe('impulse and continuous heat', () => {
  it('separates bouncing crystals from dead slag over a sustained stream', () => {
    const r = runBrassCertification(GEODE_CRUSHER_CHIMNEY);
    expect(r.passed).toBe(true);
    const { raw_geode, raw_crystal, slag_gravel } = r.ledger;
    expect(raw_geode.consumed).toBeGreaterThan(10);
    expect(raw_geode.consumed).toBe(raw_geode.accepted);
    expect(raw_crystal.produced).toBe(raw_geode.consumed);
    expect(slag_gravel.produced).toBe(2 * raw_geode.consumed);
    for (const d of r.deliveries) expect(d.portId).toBe(d.kind === 'raw_crystal' ? 'crystal' : 'slag');
    expect(balances(r.ledger)).toBe(true);
  });

  it('requires an impact, reserves fragment slots and cracks on a powered hammer strike', () => {
    const bp = structuredClone(GEODE_CRUSHER_CHIMNEY);
    bp.fixtures = [{ kind: 'cam_hammer', id: 'hammer', x: 120, y: 100, width: 120, height: 24, stroke: 180 }];
    const s = create({ cabinets: [{ id: 'c', x: 0, y: 0, blueprint: bp }], maxActiveItems: 3 });
    s.seedItem('c', 'raw_geode', { x: 120, y: 220 });
    expect(s.offer('c', 'rubber_husk')).toBe(false);
    s.step(2);
    expect(s.getSnapshot().items[0].kind).toBe('raw_geode');
    s.step(10);
    const a = s.getSnapshot();
    expect(a.items.map((i) => i.kind).sort()).toEqual(['raw_crystal', 'slag_gravel', 'slag_gravel']);
    expect(balances(a.cabinets[0].ledger)).toBe(true);
  });

  it('cures at nominal belt speed and chars behind a closed exit', () => {
    const r = runBrassCertification(RUBBER_KILN_BENCH);
    expect(r.passed).toBe(true);
    expect(r.ledger.cured_rubber.delivered).toBe(r.ledger.rubber_husk.consumed);
    expect(MATERIALS.cured_rubber.restitution).toBeGreaterThan(MATERIALS.rubber_husk.restitution);
    const s = create(RUBBER_KILN_BENCH);
    s.setShutter('bench', 'kiln', true);
    s.offer('bench', 'rubber_husk');
    s.step(260);
    expect(s.getSnapshot().items[0].kind).toBe('cured_rubber');
    s.step(260);
    expect(s.getSnapshot().items[0].kind).toBe('carbon_charge');
    s.setShutter('bench', 'kiln', false);
    s.step(60);
    const ledger = s.getSnapshot().cabinets[0].ledger;
    expect(ledger.cured_rubber.consumed).toBe(1);
    expect(ledger.carbon_charge.delivered).toBe(1);
    expect(balances(ledger)).toBe(true);
  });

  it('cools outside the lamp and sags proportionally on the shared shaft', () => {
    const bp = structuredClone(RUBBER_KILN_BENCH);
    Object.assign(bp.fixtures[1], { x: 120, width: 100 });
    const s = create(bp);
    s.supplyTorque = 1;
    s.seedItem('bench', 'rubber_husk', { x: 120, y: 360 });
    s.step(50);
    expect(s.actualRPM).toBe(30);
    const heat = s.getSnapshot().items[0].heatSec;
    expect(heat).toBeGreaterThan(0.4);
    s.step(24);
    expect(s.getSnapshot().items[0].heatSec).toBeCloseTo(heat - 0.1, 5);
  });
});

describe('continuous workshop', () => {
  it('keeps bounded history and balanced production for 30 simulated minutes', () => {
    const s = create(MILESTONE_0_WALL);
    for (let minute = 0; minute < 30; minute++) {
      s.step(3600);
      const a = s.getSnapshot();
      expect(a.activeItemCount + a.reservedSlots + a.recoveryTray.length).toBeLessThanOrEqual(
        s.maxActiveItems,
      );
      for (const c of a.cabinets) expect(balances(c.ledger)).toBe(true);
    }
    const a = s.getSnapshot();
    expect(s.captureFailureProfile('crusher')).toHaveLength(1800);
    expect(a.caught.crystal.raw_crystal).toBeGreaterThan(890);
    expect(a.caught.rubber.cured_rubber).toBeGreaterThan(890);
    expect(a.recoveryTray).toHaveLength(0);
  }, 30000);

  it('repeats the four-cabinet wall exactly across different stepping batches', () => {
    const a = create(MILESTONE_0_WALL),
      b = create(MILESTONE_0_WALL);
    a.step(2400);
    for (let t = 0; t < 2400; t += 60) b.step(60);
    const snapshot = a.getSnapshot();
    expect(JSON.stringify(snapshot)).toBe(JSON.stringify(b.getSnapshot()));
    expect(snapshot.loadTorque).toBe(6);
    expect(snapshot.cabinets).toHaveLength(4);
    expect(snapshot.caught.rubber.cured_rubber).toBeGreaterThan(5);
    expect(snapshot.caught.crystal.raw_crystal).toBeGreaterThan(10);
    expect(snapshot.caught.slag.slag_gravel).toBeGreaterThan(20);
    for (const c of snapshot.cabinets) expect(balances(c.ledger)).toBe(true);
    expect(snapshot.cabinets[3].ledger.rubber_husk.accepted).toBeGreaterThan(5);
    snapshot.cabinets[0].ledger.iron_nugget.accepted = -1;
    expect(a.getSnapshot()).toEqual(b.getSnapshot());
  });

  it('bounds occupancy, reports a sustained jam, and drains exact identities once', () => {
    const s = create({ ...MILESTONE_0_WALL, spawners: [], closures: [], maxActiveItems: 2 });
    s.setShutter('sort-b', 'iron', true);
    s.setShutter('sort-b', 'rubber', true);
    s.offer('sort-b', 'iron_nugget');
    s.step(60);
    s.offer('sort-b', 'rubber_husk');
    s.step(720);
    expect(s.offer('sort-a', 'iron_nugget')).toBe(false);
    const before = s.getSnapshot();
    expect(before.activeItemCount).toBe(2);
    expect(before.cabinets[1].pilot).toBe('jammed');
    s.drainCabinetToRecoveryTray('sort-b');
    s.drainCabinetToRecoveryTray('sort-b');
    const after = s.getSnapshot();
    expect(after.activeItemCount).toBe(0);
    expect(after.recoveryTray).toEqual(before.items.map(({ id, kind, heatSec }) => ({ id, kind, heatSec })));
    for (const c of after.cabinets) expect(balances(c.ledger)).toBe(true);
  });
});

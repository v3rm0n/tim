import { STARTER_KILN, type WorkshopStock } from './blueprints';
import { commandWall, type ReplayableWall } from './replay';
import type { FactorySnapshot } from './factorySimulation';
import { MAG_SORTER_BENCH, GEODE_CRUSHER_CHIMNEY } from './presets';
import { FIXED_DT, type FactoryWall, type FactoryItemKind } from './types';

export const SLOT_ANCHORS = {
  'sort-a': { x: 160, y: 320 },
  'sort-b': { x: 1280, y: 320 },
  crusher: { x: 2480, y: 320 },
  kiln: { x: 960, y: 1040 },
} as const;
type Phase = 1 | 2 | 3 | 'complete';
type Product = 'iron_nugget' | 'raw_crystal' | 'cured_rubber';
const products: Product[] = ['iron_nugget', 'raw_crystal', 'cured_rubber'];
const targets = {
  1: { iron_nugget: 12, raw_crystal: 6, cured_rubber: 0 },
  2: { iron_nugget: 24, raw_crystal: 12, cured_rubber: 0 },
  3: { iron_nugget: 24, raw_crystal: 12, cured_rubber: 10 },
};
function spawners(phase: Phase, start: number): NonNullable<FactoryWall['spawners']> {
  const feed: FactoryItemKind[] = ['iron_nugget', 'rubber_husk', 'iron_nugget'];
  const sources: NonNullable<FactoryWall['spawners']> = [
    { cabinetId: 'sort-a', intervalTicks: 200, feed },
    { cabinetId: 'crusher', intervalTicks: phase === 1 ? 600 : 300 },
  ];
  if (phase !== 1) sources.push({ cabinetId: 'sort-b', intervalTicks: 200, offset: start + 100, feed });
  return sources;
}
function chute(x: number, end: number) {
  return {
    x: (x + end) / 2,
    y: 944,
    width: Math.hypot(end - x, 132),
    height: 10,
    angle: Math.atan2(132, end - x),
  };
}
export const MILESTONE_0_PLAYABLE_WALL: FactoryWall = {
  cabinets: [
    { id: 'sort-a', ...SLOT_ANCHORS['sort-a'], blueprint: MAG_SORTER_BENCH },
    { id: 'crusher', ...SLOT_ANCHORS.crusher, blueprint: GEODE_CRUSHER_CHIMNEY },
    { id: 'kiln', ...SLOT_ANCHORS.kiln, blueprint: STARTER_KILN },
  ],
  ramps: [chute(440, 1044), chute(1720, 1116)],
  catchers: [
    { id: 'iron-a', x: 680, y: 848, width: 140, height: 42 },
    { id: 'iron-b', x: 1800, y: 848, width: 140, height: 42 },
    { id: 'crystal', x: 2920, y: 1350, width: 96, height: 80 },
    { id: 'slag', x: 2760, y: 1350, width: 200, height: 80 },
    { id: 'rubber', x: 1820, y: 1410, width: 90, height: 130 },
  ],
  gutterY: 2240,
  baseRPM: 60,
  supplyTorque: 6,
  maxActiveItems: 256,
  spawners: spawners(1, 0),
};
const empty = () => ({ iron_nugget: 0, raw_crystal: 0, cured_rubber: 0, gutter: 0 });
type Counts = ReturnType<typeof empty>;
function totals(s: Pick<FactorySnapshot, 'caught' | 'gutterCount'>): Counts {
  return {
    iron_nugget: (s.caught['iron-a']?.iron_nugget ?? 0) + (s.caught['iron-b']?.iron_nugget ?? 0),
    raw_crystal: s.caught.crystal?.raw_crystal ?? 0,
    cured_rubber: s.caught.rubber?.cured_rubber ?? 0,
    gutter: s.gutterCount,
  };
}
export interface ScenarioOptions {
  fastMode?: boolean;
}
export class ScenarioTracker {
  readonly windowTicks: number;
  readonly holdTicks: number;
  private start = 0;
  private tick = 0;
  private current: Phase = 1;
  private history: { tick: number; counts: Counts }[] = [];
  private last = empty();
  private counts = empty();
  private mixBStart = 0;
  get phase() {
    return this.current;
  }
  constructor({ fastMode = false }: ScenarioOptions = {}) {
    this.windowTicks = (fastMode ? 30 : 120) / FIXED_DT;
    this.holdTicks = (fastMode ? 30 : 600) / FIXED_DT;
  }
  /** Cumulative catcher counters avoid double-counting intermediate cabinet exits. */
  update(snapshot: Pick<FactorySnapshot, 'tick' | 'caught' | 'gutterCount'>, stock?: WorkshopStock) {
    if (snapshot.tick < this.tick) throw new RangeError('Scenario time must be monotonic');
    this.tick = snapshot.tick;
    const now = totals(snapshot);
    const diff = empty();
    const keys = [...products, 'gutter'] as const;
    for (const k of keys) {
      diff[k] = now[k] - this.last[k];
      this.counts[k] += diff[k];
    }
    // Credit only newly collected products, never repeated UI reads or cabinet exits.
    if (stock) for (const k of products) if (diff[k] > 0) stock[k] = (stock[k] ?? 0) + diff[k];
    this.last = now;
    if (keys.some((k) => diff[k])) this.history.push({ tick: this.tick, counts: diff });
    while (this.history.length && this.history[0].tick <= this.tick - this.windowTicks) {
      const expired = this.history.shift()!;
      for (const k of keys) this.counts[k] -= expired.counts[k];
    }
    const status = this.status();
    if (this.current !== 'complete' && status.progress >= 1) {
      if (this.current === 1) this.mixBStart = this.tick;
      this.current = this.current === 1 ? 2 : this.current === 2 ? 3 : 'complete';
      if (this.current !== 'complete') {
        this.start = this.tick;
        this.history = [];
        this.counts = empty();
      }
    }
    return this.status();
  }
  status() {
    const phase = this.current;
    const elapsed = this.tick - this.start;
    const cycle = elapsed % (40 / FIXED_DT);
    const cycling = phase === 3;
    const shutterClosed = cycling && cycle >= 25 / FIXED_DT;
    const perMin = 60 / (this.windowTicks * FIXED_DT);
    const rates = {
      iron_nugget: this.counts.iron_nugget * perMin,
      raw_crystal: this.counts.raw_crystal * perMin,
      cured_rubber: this.counts.cured_rubber * perMin,
    };
    const goal = targets[phase === 'complete' ? 3 : phase];
    const duration = cycling ? this.windowTicks : this.holdTicks;
    const progress =
      phase === 'complete'
        ? 1
        : Math.min(1, elapsed / duration, ...products.map((k) => (goal[k] ? rates[k] / goal[k] : 1)));
    const prompt =
      phase === 'complete'
        ? 'Milestone 0 complete'
        : [
            'Deliver 12 iron and 6 crystals per minute.',
            'Stamp a second sorter in B. Deliver 24 iron and 12 crystals per minute.',
            'Maintain 24 iron, 12 crystals and 10 cured rubber per minute through shutter cycles.',
          ][phase - 1];
    return {
      phase,
      progress,
      rates,
      targets: goal,
      prompt,
      recirculationRatePerMin: this.counts.gutter * perMin,
      shutterClosed,
      secondsUntilToggle: cycling ? (shutterClosed ? 40 : 25) - cycle * FIXED_DT : null,
      spawners: spawners(phase, this.mixBStart),
    };
  }
  /** Apply changes after each tick, before the next spawn or physics step. */
  step(wall: ReplayableWall, stock?: WorkshopStock) {
    const before = this.status();
    wall.step();
    const sim = 'simulation' in wall ? wall.simulation : wall;
    const snapshot = sim.deliveryCounters();
    const after = this.update(snapshot, stock);
    if (before.phase !== after.phase) commandWall(wall, { cmd: 'spawners', spawners: after.spawners });
    if (before.shutterClosed !== after.shutterClosed || before.phase !== after.phase)
      for (const c of sim.getWallConfig().cabinets)
        for (const p of c.blueprint.ports)
          if (p.kind === 'exit_throat' && products.some((k) => p.product === k))
            commandWall(wall, { cmd: 'shutter', cabinetId: c.id, portId: p.id, closed: after.shutterClosed });
    return after;
  }
}
export function createMilestone0Scenario(options: ScenarioOptions = {}) {
  return { wall: structuredClone(MILESTONE_0_PLAYABLE_WALL), tracker: new ScenarioTracker(options) };
}

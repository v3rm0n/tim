import { wallSegments } from './chassisGeometry';
import { commandWall, type ReplayableWall } from './replay';
import type { FactorySnapshot } from './factorySimulation';
import { MAG_SORTER_BENCH, GEODE_CRUSHER_CHIMNEY, RUBBER_KILN_BENCH } from './presets';
import { CHASSIS, MATERIALS, type CabinetBlueprint, type FactoryItemKind } from './types';

export interface BlueprintCertSummary {
  passed: boolean;
  testedRatePerMin: number;
  yieldPct: number;
  maxRecoverySec?: number;
  balanced: boolean;
}
export type WorkshopStock = Partial<Record<FactoryItemKind, number>>;
export interface BlueprintVersion {
  id: string;
  familyId: string;
  version: number;
  blueprint: CabinetBlueprint;
  brass?: BlueprintCertSummary;
  gold?: BlueprintCertSummary;
  stampCost: WorkshopStock;
}
export type BlueprintLibrary = Record<string, readonly BlueprintVersion[]>;
export type InstalledVersions = Record<string, BlueprintVersion>;
export const STARTING_STOCK: WorkshopStock = Object.freeze({ iron_nugget: 32 });
const kinds = Object.keys(MATERIALS) as FactoryItemKind[];

export function computeStampCost(bp: CabinetBlueprint): WorkshopStock {
  const { cols, rows } = CHASSIS[bp.chassis];
  const cost: WorkshopStock = { iron_nugget: Math.ceil((cols * rows) / 10) + bp.fixtures.length };
  for (const f of bp.fixtures) {
    if (f.kind === 'pressure_switch' || f.kind === 'focal_lamp')
      cost.raw_crystal = (cost.raw_crystal ?? 0) + 1;
    if (f.kind === 'conveyor') cost.cured_rubber = (cost.cured_rubber ?? 0) + 1;
  }
  return cost;
}
export function canAfford(stock: WorkshopStock, cost: WorkshopStock) {
  return kinds.every(
    (k) =>
      Number.isSafeInteger(cost[k] ?? 0) &&
      Number.isSafeInteger(stock[k] ?? 0) &&
      Number.isSafeInteger((stock[k] ?? 0) - (cost[k] ?? 0)) &&
      (stock[k] ?? 0) >= (cost[k] ?? 0),
  );
}
/** Positive deltas spend stock, negative ones return parts. No partial writes. */
export function applyCostDelta(stock: WorkshopStock, delta: WorkshopStock) {
  if (!canAfford(stock, delta)) return false;
  for (const k of kinds) if (delta[k]) stock[k] = (stock[k] ?? 0) - delta[k]!;
  return true;
}
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
export function publishVersion(
  lib: BlueprintLibrary,
  familyId: string,
  blueprint: CabinetBlueprint,
  certs: Pick<BlueprintVersion, 'brass' | 'gold'> = {},
) {
  wallSegments(blueprint);
  const versions = lib[familyId] ?? [];
  const version = versions.length + 1;
  const entry: BlueprintVersion = freeze(
    structuredClone({
      ...certs,
      id: familyId + '-v' + version,
      familyId,
      version,
      blueprint,
      stampCost: computeStampCost(blueprint),
    }),
  );
  lib[familyId] = Object.freeze([...versions, entry]);
  return entry;
}
// Leave 160 board units unheated so the shutter queue can wait without charring.
export const STARTER_KILN: CabinetBlueprint = {
  ...RUBBER_KILN_BENCH,
  fixtures: RUBBER_KILN_BENCH.fixtures.map((f) =>
    f.kind === 'focal_lamp' ? { ...f, x: 460, width: 360 } : f,
  ),
};
export function createInitialLibrary(): BlueprintLibrary {
  const lib: BlueprintLibrary = Object.create(null);
  publishVersion(lib, 'sorter', MAG_SORTER_BENCH);
  publishVersion(lib, 'crusher', GEODE_CRUSHER_CHIMNEY);
  publishVersion(lib, 'kiln', STARTER_KILN);
  return lib;
}
export function portCompatible(a: CabinetBlueprint, b: CabinetBlueprint) {
  return (
    a.chassis === b.chassis &&
    a.ports.length === b.ports.length &&
    a.ports.every((p) =>
      b.ports.some(
        (q) =>
          p.id === q.id &&
          p.side === q.side &&
          p.slotCell === q.slotCell &&
          p.width === q.width &&
          p.kind === q.kind,
      ),
    )
  );
}
function torque(bp: CabinetBlueprint) {
  return bp.fixtures.reduce(
    (n, f) => n + (['cam_hammer', 'conveyor'].includes(f.kind) ? (f.loadTorque ?? 1) : 0),
    0,
  );
}
export type RetrofitMode = 'batch' | 'canary';
export function previewRetrofit(
  wall: FactorySnapshot,
  installed: InstalledVersions,
  target: BlueprintVersion,
  mode: RetrofitMode = 'batch',
  selectedId?: string,
) {
  const counts = { compatible: 0, awaitingDrain: 0, requiresReroute: 0 };
  const cabinets = wall.cabinets.flatMap((c) => {
    const old = installed[c.id];
    if (old?.familyId !== target.familyId || old.version === target.version) return [];
    const status = !portCompatible(c.blueprint, target.blueprint)
      ? 'requiresReroute'
      : c.pilot === 'jammed' || Object.values(c.ledger).some((row) => row.final > 0)
        ? 'awaitingDrain'
        : 'compatible';
    counts[status]++;
    return [{ id: c.id, status } as const];
  });
  const eligible = cabinets.filter((c) => c.status !== 'requiresReroute');
  const canary =
    selectedId !== undefined
      ? eligible.find((c) => c.id === selectedId)
      : (eligible.find((c) => c.status === 'compatible') ?? eligible[0]);
  const swaps = mode === 'batch' ? eligible : canary ? [canary] : [];
  const costDelta: WorkshopStock = {};
  let torqueDelta = 0;
  for (const { id } of swaps) {
    const old = installed[id];
    for (const k of kinds) {
      const diff = (target.stampCost[k] ?? 0) - (old.stampCost[k] ?? 0);
      if (diff) costDelta[k] = (costDelta[k] ?? 0) + diff;
    }
    torqueDelta += torque(target.blueprint) - torque(old.blueprint);
  }
  return { counts, cabinets, swaps, costDelta, torqueDelta };
}
export function executeRetrofit(
  wall: ReplayableWall,
  installed: InstalledVersions,
  target: BlueprintVersion,
  stock: WorkshopStock,
  mode: RetrofitMode = 'batch',
  selectedId?: string,
) {
  const sim = 'simulation' in wall ? wall.simulation : wall;
  const plan = previewRetrofit(sim.getSnapshot(), installed, target, mode, selectedId);
  wallSegments(target.blueprint);
  if (!plan.swaps.length || !applyCostDelta(stock, plan.costDelta)) return { ...plan, applied: false };
  for (const { id, status } of plan.swaps) {
    if (status === 'awaitingDrain') commandWall(wall, { cmd: 'drain', cabinetId: id });
    commandWall(wall, { cmd: 'replace_cabinet', cabinetId: id, blueprint: target.blueprint });
    installed[id] = target;
  }
  return { ...plan, applied: true };
}

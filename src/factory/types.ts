export { PPM } from '../types/game';
export const CHASSIS_CELL = 80;
export const SUB_STEP = 20;
export const WALL_THICKNESS = 24;
export const FIXED_DT = 1 / 60;

function chassis(cols: number, rows: number) {
  return { cols, rows, width: cols * CHASSIS_CELL, height: rows * CHASSIS_CELL };
}
export const CHASSIS = {
  pocket_6x6: chassis(6, 6),
  bench_10x6: chassis(10, 6),
  chimney_6x12: chassis(6, 12),
  grand_12x10: chassis(12, 10),
};

function material(
  radius: number,
  density: number,
  restitution: number,
  friction: number,
  ferrous = false,
  brittleCrackImpulse = Infinity,
) {
  return {
    radius,
    density,
    restitution,
    friction,
    ferrous,
    brittleCrackImpulse,
    thermalCureSec: 1.5,
    thermalCharSec: 4,
    thermalCoolRate: 0.25,
  };
}
export const MATERIALS = {
  iron_nugget: material(14, 5, 0.06, 0.3, true),
  rubber_husk: material(16, 1, 0, 0.5),
  raw_geode: material(20, 3, 0.08, 0.4, false, 6),
  raw_crystal: material(10, 2, 0.84, 0.15),
  slag_gravel: material(8, 2, 0, 0.4),
  cured_rubber: material(16, 1, 0.88, 0.5),
  carbon_charge: material(16, 1, 0, 0.6),
};
export type FactoryItemKind = keyof typeof MATERIALS;
export interface Point {
  x: number;
  y: number;
}
export interface Box extends Point {
  width: number;
  height: number;
  angle?: number;
}
export interface CabinetPort {
  id: string;
  side: 'top' | 'bottom' | 'left' | 'right';
  /** Zero-based cell, centered at (slotCell + 0.5) * 80. */
  slotCell: number;
  width: number;
  kind:
    'standard_throat' | 'metered_throat' | 'exit_throat' | 'relief_throat' | 'through_axle' | 'optical_lens';
  product?: FactoryItemKind;
}
export interface CabinetFixture extends Box {
  id: string;
  kind:
    | 'plank'
    | 'magnet'
    | 'fan'
    | 'seesaw'
    | 'anvil'
    | 'cam_hammer'
    | 'conveyor'
    | 'sieve_bar'
    | 'focal_lamp'
    | 'pressure_switch'
    | 'input_gate'
    | 'overflow_weir';
  strength?: number;
  loadTorque?: number;
  stroke?: number;
  signal?: string;
  press?: number;
  release?: number;
}
export interface CabinetBlueprint {
  name: string;
  chassis: keyof typeof CHASSIS;
  ports: CabinetPort[];
  fixtures: CabinetFixture[];
  feed: FactoryItemKind[];
}
export interface DeployedCabinet extends Point {
  id: string;
  blueprint: CabinetBlueprint;
}
export type CabinetPilotState = 'running' | 'starved' | 'blocked' | 'relieving' | 'jammed';
export interface MaterialAccountingRow {
  offered: number;
  accepted: number;
  rejected: number;
  initial: number;
  produced: number;
  consumed: number;
  delivered: number;
  scrapped: number;
  final: number;
}
export type MaterialLedger = Record<FactoryItemKind, MaterialAccountingRow>;
export function emptyLedger(): MaterialLedger {
  return Object.fromEntries(
    Object.keys(MATERIALS).map((k) => [
      k,
      {
        offered: 0,
        accepted: 0,
        rejected: 0,
        initial: 0,
        produced: 0,
        consumed: 0,
        delivered: 0,
        scrapped: 0,
        final: 0,
      },
    ]),
  ) as MaterialLedger;
}
export function balances(ledger: MaterialLedger) {
  return Object.values(ledger).every(
    (r) =>
      r.initial + r.accepted + r.produced === r.consumed + r.delivered + r.scrapped + r.final &&
      r.offered === r.accepted + r.rejected,
  );
}
export interface CeilingFeeder extends Point {
  id: string;
  intervalTicks: number;
  feed: FactoryItemKind[];
  offset?: number;
  vx?: number;
  vy?: number;
}
export interface WallConveyor extends Box {
  strength?: number;
  loadTorque?: number;
}
export interface Catcher extends Box {
  id: string;
  expectedKind?: FactoryItemKind;
  targetCount?: number;
  label?: string;
  isScrapSink?: boolean;
  shutterPeriod?: number;
  shutterDuration?: number;
}
export interface FactoryWall {
  bounds?: { width: number; height: number };
  feeders?: CeilingFeeder[];
  conveyors?: WallConveyor[];
  cabinets: DeployedCabinet[];
  ramps?: Box[];
  catchers?: Catcher[];
  gutterY?: number;
  spawners?: { cabinetId: string; intervalTicks: number; offset?: number; feed?: FactoryItemKind[] }[];
  closures?: { cabinetId: string; portId: string; period: number; duration: number }[];
  maxActiveItems?: number;
  baseRPM?: number;
  supplyTorque?: number;
}
export interface Arrival {
  kind: FactoryItemKind;
  portId: string;
  /** Cabinet-local board units, with velocity in Rapier metres/second. */
  position: Point;
  velocity: Point;
  angle: number;
  spin: number;
  heatSec: number;
}
export interface FailureFrame {
  arrivals: (FactoryItemKind | Arrival)[];
  rpm: number;
  shutters: Record<string, boolean>;
}
export type FailureProfile = FailureFrame[];

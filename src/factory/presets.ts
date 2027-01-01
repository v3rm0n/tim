import type { CabinetBlueprint, CabinetFixture, CabinetPort, FactoryItemKind, FactoryWall } from './types';

function input(slotCell: number): CabinetPort {
  return { id: 'in', kind: 'standard_throat', slotCell, width: 72, side: 'top' };
}
function output(id: string, slotCell: number, product: FactoryItemKind, width = 72): CabinetPort {
  return { id, kind: 'exit_throat', side: 'bottom', slotCell, width, product };
}
function ramp(id: string, x: number, y: number, x2: number, y2: number): CabinetFixture {
  return {
    id,
    kind: 'plank',
    x: (x + x2) / 2,
    y: (y + y2) / 2,
    width: Math.hypot(x2 - x, y2 - y),
    height: 12,
    angle: Math.atan2(y2 - y, x2 - x),
  };
}
function sorter(pocket: boolean, safe = false): CabinetBlueprint {
  const x = pocket ? 200 : 360;
  const fixtures: CabinetFixture[] = [
    { id: 'pole', kind: 'magnet', x: x + 130, y: 125, width: 290, height: 210, strength: 490 },
    ramp('left', x - 170, 340, x - 36, 462),
    ramp('right', x + 196, 462, x + 268, 340),
    ramp('split-left', x + 36, 462, x + 80, 354),
    ramp('split-right', x + 80, 354, x + 124, 462),
  ];
  if (safe)
    fixtures.push(
      {
        kind: 'pressure_switch',
        id: 'plate',
        x: x + 80,
        y: 400,
        width: 248,
        height: 160,
        press: 5,
        release: 1,
      },
      { kind: 'input_gate', id: 'gate', x, y: 12, width: 84, height: 10, signal: 'plate' },
      { ...ramp('weir', x + 300, 350, x + 410, 450), kind: 'overflow_weir' },
    );
  return {
    name: safe ? 'Stall-safe sorter' : pocket ? 'Pocket sorter' : 'Bench sorter',
    chassis: pocket ? 'pocket_6x6' : 'bench_10x6',
    feed: ['iron_nugget', 'rubber_husk'],
    ports: [
      input((x - 40) / 80),
      output('rubber', (x - 40) / 80, 'rubber_husk'),
      output('iron', (x - 40) / 80 + 2, 'iron_nugget'),
      ...(safe
        ? [{ id: 'spill', kind: 'relief_throat' as const, side: 'bottom' as const, slotCell: 9, width: 72 }]
        : []),
    ],
    fixtures,
  };
}
export const MAG_SORTER_BENCH = sorter(false);
export const MAG_SORTER_POCKET = sorter(true);
export const STALL_SAFE_SORTER_BENCH = sorter(false, true);
export const GEODE_CRUSHER_CHIMNEY: CabinetBlueprint = {
  name: 'Geode crusher',
  chassis: 'chimney_6x12',
  feed: ['raw_geode'],
  ports: [input(1), output('slag', 3, 'slag_gravel', 144), output('crystal', 5, 'raw_crystal')],
  fixtures: [
    { id: 'cam', kind: 'cam_hammer', x: 60, y: 340, width: 82, height: 32, stroke: 180, loadTorque: 4 },
    { ...ramp('impact', 40, 570, 190, 620), kind: 'anvil' },
    ramp('slag-guide', 5, 730, 210, 942),
    ramp('divider', 350, 942, 380, 800),
    ramp('crystal-guide', 380, 800, 404, 942),
  ],
};
export const RUBBER_KILN_BENCH: CabinetBlueprint = {
  name: 'Rubber kiln',
  chassis: 'bench_10x6',
  feed: ['rubber_husk'],
  ports: [input(1), { ...output('kiln', 4, 'cured_rubber'), side: 'right' }],
  fixtures: [
    { kind: 'conveyor', id: 'belt', x: 400, y: 384, width: 800, height: 16, strength: 180, loadTorque: 2 },
    { kind: 'focal_lamp', id: 'lamp', x: 540, y: 340, width: 520, height: 120 },
  ],
};
export const MILESTONE_0_WALL: FactoryWall = {
  baseRPM: 60,
  supplyTorque: 6,
  maxActiveItems: 256,
  cabinets: [
    { id: 'sort-a', x: 0, y: 0, blueprint: STALL_SAFE_SORTER_BENCH },
    { id: 'sort-b', x: 960, y: 0, blueprint: MAG_SORTER_BENCH },
    { id: 'crusher', x: 1920, y: 0, blueprint: GEODE_CRUSHER_CHIMNEY },
    { id: 'kiln', x: 240, y: 720, blueprint: RUBBER_KILN_BENCH },
  ],
  ramps: [
    ramp('birch', 180, 530, 320, 648),
    ramp('guide', 400, 648, 452, 530),
    ramp('return', 1160, 620, 1300, 730),
  ],
  spawners: [
    { cabinetId: 'sort-a', intervalTicks: 60 },
    { cabinetId: 'sort-b', intervalTicks: 72, offset: 24 },
    { cabinetId: 'crusher', intervalTicks: 120 },
  ],
  closures: [{ cabinetId: 'sort-a', portId: 'iron', period: 600, duration: 150 }],
  catchers: [
    { id: 'iron-a', x: 524, y: 570, width: 140, height: 60 },
    { id: 'iron-b', x: 1480, y: 570, width: 140, height: 60 },
    { id: 'husk', x: 1330, y: 800, width: 200, height: 60 },
    { id: 'crystal', x: 2360, y: 1040, width: 96, height: 60 },
    { id: 'slag', x: 2200, y: 1040, width: 200, height: 60 },
    { id: 'rubber', x: 1100, y: 1090, width: 80, height: 120 },
  ],
  gutterY: 1400,
};

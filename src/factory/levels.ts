import type { FactorySnapshot } from './factorySimulation';
import { MAG_SORTER_BENCH, MAG_SORTER_POCKET } from './presets';
import type {
  Box,
  CabinetBlueprint,
  Catcher,
  CeilingFeeder,
  DeployedCabinet,
  FactoryItemKind,
  FactoryWall,
  WallConveyor,
} from './types';

// The anvil sends the elastic crystal over the kiln. The smaller slag falls
// past the end of the belt while the husk lands on it and travels under the lamp.
export const HARVEST_MILL: CabinetBlueprint = {
  name: 'Harvest mill',
  chassis: 'bench_10x6',
  feed: ['raw_geode', 'rubber_husk'],
  ports: [
    { id: 'in', kind: 'standard_throat', slotCell: 8, width: 72, side: 'top' },
    { id: 'crystal', kind: 'exit_throat', slotCell: 0, width: 76, side: 'bottom', product: 'raw_crystal' },
    { id: 'rubber', kind: 'exit_throat', slotCell: 2, width: 76, side: 'bottom', product: 'cured_rubber' },
    { id: 'slag', kind: 'exit_throat', slotCell: 5, width: 112, side: 'bottom', product: 'slag_gravel' },
  ],
  fixtures: [
    { id: 'divider', kind: 'sieve_bar', x: 418, y: 466, width: 6, height: 28 },
    { id: 'belt', kind: 'conveyor', x: 332, y: 452, width: 158, height: 16, strength: -95 },
    { id: 'lamp', kind: 'focal_lamp', x: 340, y: 380, width: 300, height: 200 },
    { id: 'anvil', kind: 'anvil', x: 680, y: 180, width: 140, height: 12, angle: -0.48 },
  ],
};
export interface FactoryLevel {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  hint: string;
  bounds: { width: number; height: number };
  feeder: CeilingFeeder;
  catchers: Catcher[];
  baseRPM: number;
  supplyTorque: number;
  gutterY: number;
  referenceSolution: {
    cabinets: (DeployedCabinet & { familyId: string; version: number })[];
    ramps: Box[];
    conveyors: WallConveyor[];
  };
}
function level(
  id: number,
  title: string,
  subtitle: string,
  hint: string,
  iron: number,
  crystals = 0,
  rubber = 0,
): FactoryLevel {
  const compact = id === 6;
  const bounds = { width: compact ? 1920 : 2400, height: 1520 };
  const origin = compact ? 320 : 480;
  const feeder: CeilingFeeder = {
    id: 'hopper',
    x: origin + 680,
    y: 28,
    intervalTicks: id === 4 ? 50 : 100,
    feed: ['iron_nugget'],
  };
  if (id !== 2) feeder.feed.push('rubber_husk');
  if (crystals) feeder.feed.push('raw_geode');
  const cabinets: FactoryLevel['referenceSolution']['cabinets'] = [
    {
      id: 'sort',
      x: feeder.x - (compact ? 200 : 360),
      y: 60,
      blueprint: compact ? MAG_SORTER_POCKET : MAG_SORTER_BENCH,
      familyId: compact ? 'pocket' : 'sorter',
      version: 1,
    },
  ];
  const ramps: Box[] = [];
  const conveyors: WallConveyor[] = [
    {
      x: origin + 920,
      y: 600,
      width: 340,
      height: 14,
      strength: id === 1 ? 150 : id === 2 ? 260 : compact ? 120 : 200,
    },
  ];
  const catchers: Catcher[] = [];
  function basket(
    id: string,
    label: string,
    x: number,
    width: number,
    expectedKind?: FactoryItemKind,
    targetCount?: number,
  ): Catcher {
    const b = {
      id,
      label,
      x: origin + x,
      y: bounds.height - 90,
      width,
      height: 100,
      expectedKind,
      targetCount,
      isScrapSink: !expectedKind,
    };
    catchers.push(b);
    return b;
  }
  if (crystals) {
    cabinets.push({ id: 'mill', x: origin, y: 640, blueprint: HARVEST_MILL, familyId: 'mill', version: 1 });
    ramps.push({ x: origin + 98, y: 1260, width: 240, height: 12, angle: Math.PI / 2 });
    basket('crystal', 'Crystals', 42, 108, 'raw_crystal', crystals);
    if (rubber) basket('rubber', 'Cured Rubber', 180, 140, 'cured_rubber', rubber);
    basket('slag', rubber ? 'Slag / Char Bin' : 'Slag Bin', 405, 250);
  } else basket('surplus', 'Surplus Bin', 680, 240);
  const ironX = id === 1 ? 1340 : id === 2 ? 1520 : compact ? 1290 : 1420;
  if (id === 5) ramps.push({ x: origin + ironX + 20, y: 1210, width: 300, height: 12, angle: Math.PI / 2 });
  const metal = basket('iron', 'Iron', ironX, 220, 'iron_nugget', iron);
  if (id === 5) Object.assign(metal, { shutterPeriod: 420, shutterDuration: 120 });
  return {
    id,
    title,
    subtitle,
    hint,
    slug: title.toLowerCase().replaceAll(' ', '-'),
    bounds,
    feeder,
    catchers,
    baseRPM: 60,
    supplyTorque: 6,
    gutterY: bounds.height,
    referenceSolution: { cabinets, ramps, conveyors },
  };
}
export const FACTORY_LEVELS: readonly FactoryLevel[] = [
  level(
    1,
    'First Sort',
    'Separate iron from rubber.',
    'Put a magnetic sorter below the nozzle and carry iron to the right.',
    10,
  ),
  level(
    2,
    'Geode Harvest',
    'Break geodes and collect crystals.',
    'Drop geodes straight onto the angled anvil in the harvest mill.',
    10,
    8,
  ),
  level(
    3,
    'Three-Way Workshop',
    'Add cured rubber to the order.',
    'Use the heated belt to catch husks while slag falls past it.',
    10,
    8,
    8,
  ),
  level(
    4,
    'Double Shift',
    'Handle twice the feed rate.',
    'Leave the mill intake clear so each impact has room to scatter.',
    20,
    14,
    12,
  ),
  level(
    5,
    'Shutter Shift',
    'Keep iron flowing through periodic closures.',
    'Guide iron down vertically so it waits on the shutter.',
    14,
    8,
    8,
  ),
  level(
    6,
    'Tight Quarters',
    'Fit the workshop into a narrower frame.',
    'Use the 6×6 Pocket sorter and keep the mill aligned under its left exit.',
    12,
    8,
    8,
  ),
];
export function levelWall(
  level: FactoryLevel,
  layout: Pick<FactoryWall, 'cabinets' | 'ramps' | 'conveyors'> = { cabinets: [] },
): FactoryWall {
  const { bounds, feeder, catchers, baseRPM, supplyTorque, gutterY } = level;
  return structuredClone({ ...layout, bounds, feeders: [feeder], catchers, baseRPM, supplyTorque, gutterY });
}
export function evaluateLevelProgress(
  level: FactoryLevel,
  snapshot: Pick<FactorySnapshot, 'caught' | 'catcherShutters'>,
) {
  let wrongTotal = 0;
  const outputs = level.catchers.flatMap(({ id, label, expectedKind, targetCount, isScrapSink }) => {
    if (isScrapSink || !expectedKind || !targetCount) return [];
    const counts = snapshot.caught[id] ?? {};
    const count = counts[expectedKind] ?? 0;
    const wrongCount = Object.values(counts).reduce((a, b) => a + b, 0) - count;
    wrongTotal += wrongCount;
    return [
      {
        id,
        label: label ?? id,
        expectedKind,
        count,
        target: targetCount,
        wrongCount,
        met: count >= targetCount,
        shutterClosed: snapshot.catcherShutters?.[id] ?? false,
      },
    ];
  });
  return { outputs, completed: outputs.every((o) => o.met) && wrongTotal === 0, wrongTotal };
}

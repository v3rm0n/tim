import {
  createInitialLibrary,
  publishVersion,
  type BlueprintLibrary,
  type BlueprintVersion,
} from './blueprints';
import { HARVEST_MILL } from './levels';
import { MAG_SORTER_POCKET } from './presets';
import { CHASSIS, MATERIALS, type Box, type CabinetBlueprint, type Point, type WallConveyor } from './types';

const KEY = 'tim-factory-campaign-v1';

export interface CampaignLayout {
  cabinets: (Point & { id: string; familyId: string; version: number })[];
  ramps: Box[];
  conveyors: WallConveyor[];
}
export interface FactoryCampaignSave {
  library: BlueprintLibrary;
  completedLevelIds: number[];
  levelLayouts: Record<number, CampaignLayout>;
}

export function createEmptyBlueprint(chassis: keyof typeof CHASSIS, name: string): CabinetBlueprint {
  const slotCell = CHASSIS[chassis].cols / 2 - 1;
  return {
    chassis,
    name,
    fixtures: [],
    feed: ['iron_nugget'],
    ports: [
      { id: 'in', kind: 'standard_throat', side: 'top', slotCell, width: 72 },
      { id: 'out', kind: 'exit_throat', side: 'bottom', slotCell, width: 72 },
    ],
  };
}
export function createStarterLibrary(): BlueprintLibrary {
  const lib = createInitialLibrary();
  publishVersion(lib, 'pocket', MAG_SORTER_POCKET);
  publishVersion(lib, 'mill', HARVEST_MILL);
  publishVersion(lib, 'blank', createEmptyBlueprint('bench_10x6', 'Empty bench'));
  return lib;
}
export function createCustomFamily(
  lib: BlueprintLibrary,
  name: string,
  blueprint: CabinetBlueprint,
  certs: Pick<BlueprintVersion, 'brass' | 'gold'> = {},
) {
  let n = 1;
  while (Object.hasOwn(lib, 'custom-' + n)) n++;
  return publishVersion(lib, 'custom-' + n, { ...blueprint, name }, certs);
}

function fresh(): FactoryCampaignSave {
  return { library: createStarterLibrary(), completedLevelIds: [], levelLayouts: {} };
}
function record(value: unknown) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function point(p: Point) {
  return record(p) && Number.isFinite(p.x) && Number.isFinite(p.y);
}
function box(b: WallConveyor) {
  return (
    point(b) &&
    b.width > 0 &&
    b.height > 0 &&
    [b.width, b.height, b.angle ?? 0, b.strength ?? 0, b.loadTorque ?? 0].every(Number.isFinite)
  );
}
function validBlueprint(bp: CabinetBlueprint) {
  return (
    typeof bp.name === 'string' &&
    Object.hasOwn(CHASSIS, bp.chassis) &&
    Array.isArray(bp.feed) &&
    bp.feed.every((k) => Object.hasOwn(MATERIALS, k)) &&
    Array.isArray(bp.ports) &&
    bp.ports.every(
      (p) =>
        typeof p.id === 'string' &&
        Number.isInteger(p.slotCell) &&
        Number.isFinite(p.width) &&
        p.width > 0 &&
        ['top', 'bottom', 'left', 'right'].includes(p.side) &&
        [
          'standard_throat',
          'metered_throat',
          'exit_throat',
          'relief_throat',
          'through_axle',
          'optical_lens',
        ].includes(p.kind),
    ) &&
    Array.isArray(bp.fixtures) &&
    bp.fixtures.every(
      (f) =>
        box(f) &&
        typeof f.id === 'string' &&
        [
          'plank',
          'magnet',
          'fan',
          'seesaw',
          'anvil',
          'cam_hammer',
          'conveyor',
          'sieve_bar',
          'focal_lamp',
          'pressure_switch',
          'input_gate',
          'overflow_weir',
        ].includes(f.kind),
    )
  );
}
function validLayout(layout: CampaignLayout, library: BlueprintLibrary) {
  return (
    record(layout) &&
    Array.isArray(layout.ramps) &&
    layout.ramps.every(box) &&
    Array.isArray(layout.conveyors) &&
    layout.conveyors.every(box) &&
    Array.isArray(layout.cabinets) &&
    layout.cabinets.every(
      (c) =>
        point(c) &&
        typeof c.id === 'string' &&
        typeof c.familyId === 'string' &&
        Number.isInteger(c.version) &&
        library[c.familyId]?.[c.version - 1],
    ) &&
    new Set(layout.cabinets.map((c) => c.id)).size === layout.cabinets.length
  );
}
const levelId = (id: number) => Number.isInteger(id) && id >= 1 && id <= 6;
export function loadCampaignSave(): FactoryCampaignSave {
  const save = fresh();
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    if (!raw) return save;
    const data: FactoryCampaignSave = JSON.parse(raw);
    if (!record(data.library) || !Array.isArray(data.completedLevelIds) || !record(data.levelLayouts))
      return save;
    // Re-publish to restore immutable versions and recompute costs. Isolate
    // damaged families so other designs and completed levels survive.
    for (const [id, versions] of Object.entries(data.library)) {
      if (!Array.isArray(versions) || !versions.length) continue;
      const restored: BlueprintLibrary = Object.create(null);
      try {
        for (const [i, v] of versions.entries()) {
          if (v.familyId !== id || v.version !== i + 1 || !validBlueprint(v.blueprint)) break;
          publishVersion(restored, id, v.blueprint, {
            ...(v.brass && { brass: v.brass }),
            ...(v.gold && { gold: v.gold }),
          });
        }
      } catch {
        /* Invalid throat geometry or missing fields. */
      }
      if (restored[id]) save.library[id] = restored[id];
    }
    save.completedLevelIds = [...new Set(data.completedLevelIds.filter(levelId))];
    for (const [id, layout] of Object.entries(data.levelLayouts)) {
      if (levelId(Number(id)) && validLayout(layout, save.library)) save.levelLayouts[Number(id)] = layout;
    }
  } catch {
    /* Invalid JSON or unavailable browser storage. */
  }
  return save;
}
export function saveCampaignSave(save: FactoryCampaignSave) {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
export function resetCampaignSave() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(KEY);
  } catch {
    /* Storage disabled. */
  }
  return fresh();
}

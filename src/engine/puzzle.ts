import { isLinkType, type InventoryItem, type LevelDefinition, type Objective, type PartInstance, type PartLink, type PartProps, type PartType } from '../types/game';
import { getPartDimensions } from './partCatalog';
import { hasAdjustableLength, minPartLength } from './geometry';
import { routeIds, toggleLink } from './linkTargets';
import { isPartProps, isPartType, isRecord, readBuildData } from './sandboxFile';
import { trayKey } from './inventory';

export type GoalKind = Exclude<Objective['kind'], 'route' | 'drive' | 'exit'>;
type GoalChoice = [kind: GoalKind, action: string];

const goals: Partial<Record<PartType, GoalChoice[]>> = {
  basket: [['filled', 'Fill the basket']],
  bell: [['rung', 'Ring the bell']],
  mouse_hole: [['triggered', 'Get a mouse home']],
  cat: [['triggered', 'Lure the cat to the fishbowl']],
  balloon: [['popped', 'Pop the balloon'], ['intact', 'Protect the balloon']],
  brick_wall: [['broken', 'Break the wall'], ['intact', 'Protect the wall']],
  candle: [['lit', 'Light the candle'], ['out', 'Put out the candle']],
  rocket: [['launched', 'Launch the rocket']],
  sensor: [['triggered', 'Light the sensor']],
  switch: [['triggered', 'Press the switch']],
  trapdoor: [['triggered', 'Open the trapdoor']],
  bucket: [['triggered', 'Load the bucket']],
  bulb: [['triggered', 'Pull the bulb cord']],
  fuse: [['triggered', 'Burn through the fuse']],
  jack_box: [['triggered', 'Launch the load']],
  solar_panel: [['powered', 'Light the solar panel']],
  generator: [['powered', 'Start the generator']],
  gerbil: [['powered', 'Wake the gerbil']],
  windmill: [['powered', 'Spin the windmill']],
  conveyor: [['powered', 'Run the conveyor']],
  fan: [['powered', 'Start the fan']],
  motor: [['powered', 'Start the motor']],
  flashlight: [['powered', 'Turn on the flashlight']],
  laser: [['powered', 'Turn on the laser']],
  magnet: [['powered', 'Turn on the magnet']],
};

export function goalChoices(part: PartInstance): GoalChoice[] {
  // Goals refer to specific starting pieces. Tray items can be stacked and replaced.
  return part.locked ? goals[part.type] ?? [] : [];
}

export const titleLimit = 48;
export const hintLimit = 160;
const maxParts = 100;
const maxLinks = 200;
const maxGoals = 8;

export interface PuzzleDraft {
  title: string;
  hint: string;
  goals: Map<string, GoalKind>;
}

export interface PuzzleData {
  version: 1;
  title: string;
  hint: string;
  parts: PartInstance[];
  links: PartLink[];
  inventory: InventoryItem[];
  linkInventory?: LevelDefinition['linkInventory'];
  goals: { id: string; kind: GoalKind }[];
}

export function puzzleIssue(parts: PartInstance[], draft: PuzzleDraft) {
  if (parts.length > maxParts) return `Use at most ${maxParts} parts in a shared puzzle.`;
  if (!parts.some(p => goalChoices(p).length)) return 'In Sandbox, lock a goal piece like a basket, bell or switch.';
  if (parts.every(p => p.locked)) return 'Unlock at least one piece in Sandbox to put it in the player’s tray.';
  if (!draft.title.trim()) return 'Give your puzzle a title.';
  if (!draft.goals.size) return 'Choose a goal for a locked piece.';
  if (draft.goals.size > maxGoals) return `Choose up to ${maxGoals} goals.`;
  for (const [id, kind] of draft.goals) {
    const part = parts.find(p => p.id === id);
    if (!part || !goalChoices(part).some(([choice]) => choice === kind)) return 'Choose a valid goal for a locked piece.';
  }
  if ([...draft.goals.values()].every(kind => kind === 'intact')) return 'Add a goal to complete while protecting the marked parts.';
}

// Only these fields cross the sharing boundary. Discard arbitrary metadata
// from imported sandbox files, including the author's part and link IDs.
function puzzleProps(type: PartType, props?: PartProps) {
  if (!props) return;
  const { width, power, ropeDrop, initiallyPowered, selfPowered, requiresPower, acceptBall, requiresPull } = props;
  if ((width !== undefined && (!hasAdjustableLength(type) || width < minPartLength(type))) ||
    (power !== undefined && Math.abs(power) > 100) || (ropeDrop !== undefined && ropeDrop > 2000)) {
    throw new Error('Unsupported part settings.');
  }
  return { width, power, ropeDrop, initiallyPowered, selfPowered, requiresPower, acceptBall, requiresPull };
}

export function createPuzzle(board: { parts: PartInstance[]; links: PartLink[] }, draft: PuzzleDraft) {
  const issue = puzzleIssue(board.parts, draft);
  if (issue) throw new Error(issue);
  const data: PuzzleData = { version: 1, title: draft.title.trim(), hint: draft.hint.trim(),
    parts: [], links: [], goals: [], inventory: [] };
  const hidden: PartInstance[] = [];
  const ids = new Map<string, string>();
  for (const { id, type, x, y, angle, flipped, locked, props } of board.parts) {
    const piece = { id: locked ? 'p' + data.parts.length : 't' + hidden.length,
      type, x, y, angle, flipped, locked, props: puzzleProps(type, props) };
    ids.set(id, piece.id);
    if (!locked) {
      hidden.push(piece);
      const item = data.inventory.find(entry => trayKey(entry) === trayKey(piece));
      if (!item) data.inventory.push({ type, count: 1, props: piece.props });
      else {
        item.count++;
        // Start at the shortest length so each piece fits before extending.
        if (getPartDimensions(type, piece.props).width < getPartDimensions(type, item.props).width) {
          item.props = piece.props;
        }
      }
    } else {
      data.parts.push(piece);
      const kind = draft.goals.get(id);
      if (kind) data.goals.push({ id: piece.id, kind });
    }
  }

  // A preinstalled wire reserves its destination. If one input is missing,
  // let the player rebuild the entire group of wires into that socket.
  const fixed = new Set(data.parts.map(p => p.id));
  const links = board.links.map(({ type, fromId, toId, fromSide, toSide, ...route }, i) => ({
    id: 'l' + i, type, fromId: ids.get(fromId)!, toId: ids.get(toId)!, fromSide, toSide,
    viaIds: type === 'rope' ? routeIds(route).map(id => ids.get(id)!) : undefined,
  }));
  const freeInputs = new Set(links.filter(l => l.type === 'wire' && !fixed.has(l.fromId)).map(l => l.toId));
  const missing: PartLink[] = [];
  for (const link of links) {
    if (fixed.has(link.fromId) && fixed.has(link.toId) && routeIds(link).every(id => fixed.has(id)) &&
      !(link.type === 'wire' && freeInputs.has(link.toId))) data.links.push(link);
    else missing.push(link);
  }
  // Share the required pieces without revealing their endpoints or routes.
  for (const { type } of missing) {
    data.linkInventory ??= {};
    data.linkInventory[type] = (data.linkInventory[type] ?? 0) + 1;
  }
  const level = readPuzzle(data);
  const parts = [...level.parts, ...hidden];
  const solution = { parts, links: connect(parts, level.links, missing) };
  return { data, level, solution };
}

function connect(parts: PartInstance[], fixed: PartLink[], additions: PartLink[]) {
  let links = fixed;
  for (const link of additions) {
    const next = toggleLink(parts, links, fixed, link);
    if (next.length !== links.length + 1) throw new Error('Check the connections in the sandbox.');
    links = next;
  }
  return links;
}

export function readPuzzle(data: unknown): LevelDefinition {
  const invalid = new Error('Invalid puzzle data.');
  if (!isRecord(data) || data.version !== 1 ||
    typeof data.title !== 'string' || !data.title.trim() || data.title.length > titleLimit ||
    typeof data.hint !== 'string' || data.hint.length > hintLimit ||
    !Array.isArray(data.parts) || data.parts.length > maxParts ||
    !Array.isArray(data.links) || data.links.length > maxLinks ||
    !Array.isArray(data.inventory) || !data.inventory.length || data.inventory.length > maxParts ||
    !Array.isArray(data.goals) || !data.goals.length || data.goals.length > maxGoals) throw invalid;

  const board = readBuildData(data);
  const parts = board.parts.map(({ id, type, x, y, angle, flipped, props }, i) => {
    if (id !== 'p' + i) throw invalid;
    return { id, type, x, y, angle, flipped, locked: true, props: puzzleProps(type, props) };
  });
  if (board.removedLinks || board.links.some(l => routeIds(l).length > parts.length)) throw invalid;
  const links = connect(parts, [], board.links.map(({ type, fromId, toId, fromSide, toSide, viaIds }, i) =>
    ({ id: 'f' + i, type, fromId, toId, fromSide, toSide, viaIds })));
  const inventory: InventoryItem[] = [];
  let size = parts.length;
  for (const item of data.inventory) {
    if (!isRecord(item) || !isPartType(item.type) || typeof item.count !== 'number' ||
      !Number.isSafeInteger(item.count) || item.count <= 0 ||
      (item.props !== undefined && !isPartProps(item.props))) throw invalid;
    const entry = { type: item.type, count: item.count, props: puzzleProps(item.type, item.props) };
    size += entry.count;
    if (size > maxParts || inventory.some(i => trayKey(i) === trayKey(entry))) throw invalid;
    inventory.push(entry);
  }

  const linkInventory: LevelDefinition['linkInventory'] = {};
  if (data.linkInventory !== undefined) {
    if (!isRecord(data.linkInventory)) throw invalid;
    let total = links.length;
    for (const [type, count] of Object.entries(data.linkInventory)) {
      if (!isLinkType(type) || typeof count !== 'number' || !Number.isSafeInteger(count) || count <= 0) throw invalid;
      total += count;
      if (total > maxLinks) throw invalid;
      linkInventory[type] = count;
    }
  }

  const objectives: Objective[] = [];
  for (const goal of data.goals) {
    if (!isRecord(goal) || objectives.some(o => o.targets[0] === goal.id)) throw invalid;
    const part = parts.find(p => p.id === goal.id);
    const choice = part && goalChoices(part).find(([kind]) => goal.kind === kind);
    if (!part || !choice) throw invalid;
    objectives.push({ kind: choice[0], targets: [part.id], label: (data.goals.length > 1 ? (objectives.length + 1) + '. ' : '') + choice[1] });
  }
  if (objectives.every(goal => goal.kind === 'intact')) throw invalid;
  return {
    id: 0, act: 'custom', slug: 'custom', title: data.title, icon: parts[0].type,
    hints: data.hint ? [data.hint] : [], autoResetAfter: 30,
    goalDescription: objectives.map(o => o.label + '.').join(' '),
    objectives, parts, links, inventory, linkInventory,
  };
}

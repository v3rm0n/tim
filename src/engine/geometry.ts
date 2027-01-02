import { BOARD_HEIGHT, BOARD_WIDTH, FRAME_THICKNESS, LinkType, PartInstance, PartType, PLACEMENT_STEP, Point, RuntimePartState } from '../types/game';
import { getPartDimensions, PART_CATALOG } from './partCatalog';
import { partModule } from '../parts/registry';

export function snapToGrid(value: number, step = PLACEMENT_STEP): number {
  return Math.round(value / step) * step;
}

export function snapAngle(radians: number, stepDeg = 15): number {
  const stepRad = (stepDeg * Math.PI) / 180;
  return Math.round(radians / stepRad) * stepRad;
}

export function hasAdjustableLength(type: PartType) {
  return type === 'fuse' || type === 'conveyor' || !!partModule(type)?.adjustableLength;
}

export function needsClearance(type: PartType, sandbox: boolean) {
  return ['mouse', 'cat', 'fishbowl', 'mouse_hole', 'jack_box', 'bulb', 'solar_panel'].includes(type) ||
    type === 'rocket' || type === 'brick_wall' || type === 'flashlight' || type === 'candle' ||
    type === 'magnifier' || type === 'fuse' || (sandbox && hasAdjustableLength(type));
}

/** Extent along the normal of a supporting surface, including a tilted load. */
export function projectedHalfHeight(part: RuntimePartState, surfaceAngle = 0) {
  const { width, height, radius } = getPartDimensions(part.type, part.props);
  const angle = part.angle - surfaceAngle;
  return radius ?? (height * Math.abs(Math.cos(angle)) + width * Math.abs(Math.sin(angle))) / 2;
}

export function clampToBoard(part: PartInstance, sandbox = false): { x: number; y: number } {
  const dims = getPartDimensions(part.type, part.props);
  const c = Math.abs(Math.cos(part.angle)), s = Math.abs(Math.sin(part.angle));
  // Preserve the looser edge placement of fixed-length campaign ramps.
  const fullBounds = part.type === 'conveyor' || needsClearance(part.type, sandbox);
  const padX = FRAME_THICKNESS + (fullBounds
    ? (dims.width * c + dims.height * s) / 2 : Math.max(dims.width * 0.35, 24));
  const padY = FRAME_THICKNESS + (fullBounds
    ? (dims.width * s + dims.height * c) / 2 : Math.max(dims.height * 0.35, 24));
  return {
    x: Math.max(padX, Math.min(BOARD_WIDTH - padX, part.x)),
    y: Math.max(padY, Math.min(BOARD_HEIGHT - padY, part.y)),
  };
}

/** Transform world point into part's local space */
export function worldToLocal(px: number, py: number, part: PartInstance): Point {
  const dx = px - part.x;
  const dy = py - part.y;
  const cos = Math.cos(-part.angle);
  const sin = Math.sin(-part.angle);
  return {
    x: dx * cos - dy * sin,
    y: dx * sin + dy * cos,
  };
}

export function hitTestPart(px: number, py: number, part: PartInstance, padding = 8): boolean {
  const spec = PART_CATALOG[part.type];
  const dims = getPartDimensions(part.type, part.props);
  if (spec.shape === 'circle' && dims.radius) {
    const dx = px - part.x;
    const dy = py - part.y;
    const r = dims.radius + padding;
    return dx * dx + dy * dy <= r * r;
  }
  const local = worldToLocal(px, py, part);
  return (
    Math.abs(local.x) <= dims.width / 2 + padding &&
    Math.abs(local.y) <= dims.height / 2 + padding
  );
}

/** Get the 4 corners of an oriented bounding box for SAT overlap testing */
function getOBBCorners(part: PartInstance, shrink = 4): Point[] {
  const dims = getPartDimensions(part.type, part.props);
  const hw = Math.max(4, dims.width / 2 - shrink);
  const hh = Math.max(4, dims.height / 2 - shrink);
  const cos = Math.cos(part.angle);
  const sin = Math.sin(part.angle);
  const locals = [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
  ];
  return locals.map((p) => ({
    x: part.x + p.x * cos - p.y * sin,
    y: part.y + p.x * sin + p.y * cos,
  }));
}

function projectPoly(corners: Point[], axis: Point): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const c of corners) {
    const d = c.x * axis.x + c.y * axis.y;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return [min, max];
}

function getAxes(corners: Point[]): Point[] {
  const axes: Point[] = [];
  for (let i = 0; i < 2; i++) {
    const a = corners[i];
    const b = corners[i + 1];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const len = Math.hypot(ex, ey) || 1;
    axes.push({ x: -ey / len, y: ex / len });
  }
  return axes;
}

export function partsOverlap(a: PartInstance, b: PartInstance): Point | null {
  if (a.id === b.id) return null;
  const specA = PART_CATALOG[a.type];
  const specB = PART_CATALOG[b.type];
  const dimsA = getPartDimensions(a.type, a.props);
  const dimsB = getPartDimensions(b.type, b.props);

  // Fast broadphase
  const maxR =
    Math.hypot(dimsA.width, dimsA.height) * 0.5 +
    Math.hypot(dimsB.width, dimsB.height) * 0.5;
  const distSq = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  if (distSq > maxR * maxR) return null;

  if (specA.shape === 'circle' && specB.shape === 'circle' && dimsA.radius && dimsB.radius) {
    const sumR = dimsA.radius + dimsB.radius - 4;
    if (distSq < sumR * sumR) {
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    return null;
  }

  // SAT for OBB vs OBB (circles approximated as tight box for build-mode check)
  const cornersA = getOBBCorners(a, 5);
  const cornersB = getOBBCorners(b, 5);
  const axes = [...getAxes(cornersA), ...getAxes(cornersB)];
  for (const axis of axes) {
    const [minA, maxA] = projectPoly(cornersA, axis);
    const [minB, maxB] = projectPoly(cornersB, axis);
    if (maxA < minB || maxB < minA) return null;
  }
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function findOverlapPoint(
  candidate: PartInstance,
  others: PartInstance[]
): Point | null {
  for (const other of others) {
    if (other.id === candidate.id) continue;
    const hit = partsOverlap(candidate, other);
    if (hit) return hit;
  }
  return null;
}

/** Keep the selection square to the board as the part turns inside it. */
export function selectionFrame(part: PartInstance) {
  const { width, height } = getPartDimensions(part.type, part.props);
  const c = Math.abs(Math.cos(part.angle)), s = Math.abs(Math.sin(part.angle));
  const halfWidth = Math.max(30, (width * c + height * s) / 2 + 12);
  const halfHeight = Math.max(30, (width * s + height * c) / 2 + 12);
  // Leave the dial on the exposed side when the piece is next to the toolbox.
  const distance = Math.max(halfWidth, 48);
  const side = part.x + distance > BOARD_WIDTH * 0.8 && part.x - distance > 42 ? -1 : 1;
  const handle = { x: part.x + side * distance, y: part.y };
  return { halfWidth, halfHeight, handle, side };
}

export const DOOR_SWING = 1.48;

export function trapdoorPose(part: RuntimePartState) {
  const dir = part.flipped ? -1 : 1;
  const offset = (getPartDimensions(part.type, part.props).width / 2 - 8) * dir;
  const hinge = { x: part.x - offset, y: part.y };
  const angle = (part.animProgress ?? 0) * DOOR_SWING * dir;
  const center = { x: hinge.x + offset * Math.cos(angle), y: hinge.y + offset * Math.sin(angle) };
  return { hinge, center, angle, dir };
}

export const CONVEYOR_ROLLER_INSET = 18;

export function minPartLength(type: PartType) {
  return type === 'conveyor' ? 100 : 60;
}

export function partFits(part: PartInstance, others: PartInstance[]) {
  const inside = getOBBCorners(part, 0).every(({ x, y }) =>
    x >= FRAME_THICKNESS && x <= BOARD_WIDTH - FRAME_THICKNESS &&
    y >= FRAME_THICKNESS && y <= BOARD_HEIGHT - FRAME_THICKNESS);
  return inside && !findOverlapPoint(part, others);
}

// Grow equally at both ends. Once either side hits something, every
// longer piece at the same center and angle would hit it too.
export function maxPartLength(part: PartInstance, others: PartInstance[]) {
  let low = minPartLength(part.type) / PLACEMENT_STEP;
  let high = Math.floor(Math.hypot(BOARD_WIDTH, BOARD_HEIGHT) / PLACEMENT_STEP);
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const props = { ...part.props, width: mid * PLACEMENT_STEP };
    if (partFits({ ...part, props }, others)) low = mid;
    else high = mid - 1;
  }
  return low * PLACEMENT_STEP;
}

export function fusePoint(fuse: RuntimePartState, progress: number): Point {
  const offset = (progress - 0.5) * getPartDimensions('fuse', fuse.props).width * (fuse.flipped ? -1 : 1);
  return { x: fuse.x + offset * Math.cos(fuse.angle), y: fuse.y + offset * Math.sin(fuse.angle) };
}

/** Attachment on the housing. Loose plugs and sender pins extend beyond this point. */
export function getLinkPortPos(part: RuntimePartState, linkType: LinkType, side: -1 | 1 = 1): Point {
  const port = partModule(part.type)?.ports?.[linkType];
  if (port) return port(part);
  const dims = getPartDimensions(part.type, part.props);
  if (linkType === 'belt') {
    // The motor axle sits above the center of the casting, including its feet.
    if (part.type === 'motor') return { x: part.x, y: part.y - 3 };
    if (part.type === 'conveyor') {
      const sign = part.flipped ? 1 : -1;
      const offset = (dims.width / 2 - CONVEYOR_ROLLER_INSET) * sign;
      return {
        x: part.x + Math.cos(part.angle) * offset,
        y: part.y + Math.sin(part.angle) * offset,
      };
    }
    return { x: part.x, y: part.y };
  }
  if (linkType === 'rope') {
    if (part.type === 'seesaw') {
      const arm = (dims.width / 2 - 12) * side;
      return { x: part.x + arm * Math.cos(part.beamAngle ?? 0), y: part.y - 16 + arm * Math.sin(part.beamAngle ?? 0) };
    }
    if (part.type === 'balloon') return { x: part.x - 29 * Math.sin(part.angle), y: part.y + 29 * Math.cos(part.angle) };
    if (part.type === 'pulley') return { x: part.x, y: part.y + 20 };
    if (part.type === 'bucket') {
      const reach = dims.height / 2 + 12;
      return { x: part.x + reach * Math.sin(part.angle), y: part.y - reach * Math.cos(part.angle) };
    }
    if (part.type === 'trapdoor') return trapdoorPose(part).hinge;
    if (part.type === 'bulb') return { x: part.x + (part.flipped ? 28 : -28), y: part.y - 28 };
    return { x: part.x, y: part.y };
  }
  // Place terminals on the housings, clear of the rotating hubs and power plugs.
  function terminal(x: number, y: number, angle = part.angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return { x: part.x + x * c - y * s, y: part.y + x * s + y * c };
  }
  const dir = part.flipped ? -1 : 1;
  if (linkType === 'power') {
    // Reversing the motor changes the shaft direction, not the casting.
    if (part.type === 'motor') return terminal(28, 16);
    if (part.type === 'fan') return terminal(dir * 10, 30);
    if (part.type === 'magnet') return terminal(dir * 14, 25);
    if (part.type === 'laser') return terminal(dir * -9, 18);
    return terminal(dims.width * 0.34, dims.height * 0.34);
  }
  if (part.type === 'fuse') return fusePoint(part, 1);
  // The switch clips beside the knot. Only a tethered balloon tilts.
  if (part.type === 'balloon') return terminal(10, 24, part.tethered ? part.angle : 0);
  if (part.type === 'pin') return terminal(10, -2);
  if (part.type === 'magnet') return terminal(0, 21);
  if (part.type === 'motor') return terminal(-29, -24);
  if (part.type === 'fan') return terminal(dir * -10, 25);
  if (part.type === 'laser') return terminal(dir * -30, 0);
  if (part.type === 'flashlight') return terminal(dir * -44, 1);
  if (part.type === 'conveyor') return terminal(0, 16);
  if (part.type === 'candle') return terminal(0, 23);
  if (part.type === 'mouse_hole') return terminal(30, 16);
  if (part.type === 'switch') return terminal(28, 6);
  if (part.type === 'sensor') return terminal(21, 0);
  if (part.type === 'trapdoor') {
    const { hinge, angle } = trapdoorPose(part);
    return { x: hinge.x + dir * 17 * Math.cos(angle), y: hinge.y + dir * 17 * Math.sin(angle) };
  }
  return { x: part.x, y: part.y };
}

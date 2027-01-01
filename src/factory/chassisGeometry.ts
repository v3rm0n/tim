import {
  CHASSIS,
  CHASSIS_CELL,
  WALL_THICKNESS as T,
  type Box,
  type CabinetBlueprint,
  type CabinetPort,
  type DeployedCabinet,
  type Point,
} from './types';

export function toWorld(c: Point, p: Point) {
  return { x: c.x + p.x, y: c.y + p.y };
}
export function isIntake(p: CabinetPort) {
  return p.kind === 'standard_throat' || p.kind === 'metered_throat';
}
export function isExit(p: CabinetPort) {
  return p.kind === 'exit_throat' || p.kind === 'relief_throat';
}
const horizontal = (side: CabinetPort['side']) => side === 'top' || side === 'bottom';
const center = (p: CabinetPort) => (p.slotCell + 0.5) * CHASSIS_CELL;

// Coordinates use the inside corner as origin. Oak extends outward.
function strip(bp: CabinetBlueprint, side: CabinetPort['side'], at: number, span: number): Box {
  const { width, height } = CHASSIS[bp.chassis];
  return horizontal(side)
    ? { x: at, y: side === 'top' ? -T / 2 : height + T / 2, width: span, height: T }
    : { x: side === 'left' ? -T / 2 : width + T / 2, y: at, width: T, height: span };
}
export function portBox(bp: CabinetBlueprint, p: CabinetPort) {
  return strip(bp, p.side, center(p), p.width);
}
export function wallSegments(bp: CabinetBlueprint) {
  const boxes: Box[] = [];
  const { width, height } = CHASSIS[bp.chassis];
  for (const side of ['top', 'bottom', 'left', 'right'] as const) {
    const length = horizontal(side) ? width : height;
    let cursor = horizontal(side) ? -T : 0;
    function fill(end: number) {
      if (end > cursor) boxes.push(strip(bp, side, (cursor + end) / 2, end - cursor));
    }
    for (const p of bp.ports
      .filter((p) => p.side === side && (isIntake(p) || isExit(p)))
      .sort((a, b) => center(a) - center(b))) {
      const start = center(p) - p.width / 2;
      if (
        !Number.isInteger(p.slotCell) ||
        p.width <= 0 ||
        start < Math.max(0, cursor) ||
        start + p.width > length
      )
        throw new RangeError('Invalid throat ' + p.id);
      fill(start);
      cursor = start + p.width;
    }
    fill(length + (horizontal(side) ? T : 0));
  }
  return boxes;
}
export function fixtureFits(bp: CabinetBlueprint, f: Box) {
  const { width, height } = CHASSIS[bp.chassis];
  const s = Math.abs(Math.sin(f.angle ?? 0)),
    c = Math.abs(Math.cos(f.angle ?? 0));
  return (
    f.width > 0 &&
    f.height > 0 &&
    Math.min(f.x, width - f.x) * 2 >= c * f.width + s * f.height &&
    Math.min(f.y, height - f.y) * 2 >= s * f.width + c * f.height
  );
}
export function flushAligned(a: DeployedCabinet, p: CabinetPort, b: DeployedCabinet, q: CabinetPort) {
  const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
  const u = toWorld(a, portBox(a.blueprint, p)),
    v = toWorld(b, portBox(b.blueprint, q));
  const dx = p.side === 'left' ? -T : p.side === 'right' ? T : 0;
  const dy = p.side === 'top' ? -T : p.side === 'bottom' ? T : 0;
  return (
    opposite[p.side] === q.side &&
    p.width === q.width &&
    u.x + dx === v.x &&
    u.y + dy === v.y &&
    ((isIntake(p) && isExit(q)) ||
      (isExit(p) && isIntake(q)) ||
      (!isExit(p) && !isIntake(p) && p.kind === q.kind))
  );
}

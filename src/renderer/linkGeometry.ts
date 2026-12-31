import { getLinkPortPos } from '../engine/geometry';
import { BOARD_HEIGHT, BOARD_WIDTH, FRAME_THICKNESS, PartLink, PartType, Point, RuntimePartState } from '../types/game';

export function pickLink(
  ctx: CanvasRenderingContext2D, paths: Map<string, Path2D>, links: PartLink[], point: Point, touchPadding: number
) {
  if (!paths.size) return;
  ctx.save();
  try {
    // Both the stored paths and pointer use board coordinates, independent of DPR.
    ctx.resetTransform();
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const width of [10, Math.max(18, 2 * touchPadding)]) {
      for (let i = links.length - 1; i >= 0; i--) {
        const link = links[i];
        const path = paths.get(link.id);
        if (!path) continue;
        ctx.lineWidth = link.type === 'belt' && width > 10 ? Math.max(width, 32) : width;
        if (ctx.isPointInStroke(path, point.x, point.y)) return link;
      }
    }
  } finally {
    ctx.restore();
  }
}

export interface Shaft extends Point {
  radius: number;
}

// Radius to the middle of the rubber, just outside each sprite's hub.
const hubRadius: Partial<Record<PartType, number>> = {
  motor: 16, gerbil: 10.5, windmill: 15, gear: 15, generator: 11.5, jack_box: 13, conveyor: 13,
};

export function shaft(part: RuntimePartState, scale = 1): Shaft {
  const port = getLinkPortPos(part, 'belt');
  return {
    x: part.x + (port.x - part.x) * scale,
    y: part.y + (port.y - part.y) * scale,
    radius: (hubRadius[part.type] ?? 15) * scale,
  };
}

// The two straight runs meet both wheels on common external tangents.
// While dragging, one hub can be entirely inside the other.
export function beltWrap(a: Shaft, b: Shaft) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const span = Math.hypot(dx, dy);
  const difference = a.radius - b.radius;
  if (span <= Math.abs(difference)) return null;
  const direction = Math.atan2(dy, dx);
  const half = Math.acos(difference / span);
  const run = Math.sqrt(span * span - difference * difference);
  const length = 2 * (run + a.radius * (Math.PI - half) + b.radius * half);
  return { top: direction - half, bottom: direction + half, length };
}

export function beltLoop(a: Shaft, b: Shaft) {
  const wrap = beltWrap(a, b);
  if (!wrap) return null;
  const path = new Path2D();
  path.arc(a.x, a.y, a.radius, wrap.bottom, wrap.top);
  path.arc(b.x, b.y, b.radius, wrap.top, wrap.bottom);
  path.closePath();
  return { path, length: wrap.length };
}

// Give the jacket some weight, and let it leave each socket towards the
// outside of the housing. Even a vertical lead will bow away from the case.
export function cableCurve(start: Point, end: Point, source: Point, target?: Point) {
  const dx = end.x - start.x, dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  const slack = Math.min(60, length * 0.19);
  const sag = slack * Math.abs(dx) / Math.max(length, 1);
  function handle(port: Point, center: Point | undefined, sign: number) {
    const x = center ? port.x - center.x : 0, y = center ? port.y - center.y : 0;
    const radius = Math.max(1, Math.hypot(x, y));
    const nx = x / radius, ny = y / radius;
    let vx = sign * dx / 3 + nx * slack * 0.8;
    let vy = sign * dy / 3 + ny * slack * 0.8 + sag;
    // When the socket faces away, turn around the rim instead of
    // drawing the lead straight across a spindle or switch button.
    const turn = Math.max(0, slack * 0.42 - (nx * vx + ny * vy));
    const along = Math.tanh((nx * vy - ny * vx) / 18) * Math.min(slack, turn);
    vx += nx * turn - ny * along;
    vy += ny * turn + nx * along;
    const inset = FRAME_THICKNESS + 5;
    return {
      x: Math.max(inset, Math.min(BOARD_WIDTH - inset, port.x + vx)),
      y: Math.max(inset, Math.min(BOARD_HEIGHT - inset, port.y + vy)),
    };
  }
  return { start, first: handle(start, source, 1), last: handle(end, target, -1), end };
}

export function cablePath({ start, first, last, end }: ReturnType<typeof cableCurve>) {
  // The wire stays straight inside the short, rigid plug at either end.
  function exit(port: Point, control: Point) {
    const dx = control.x - port.x, dy = control.y - port.y;
    const t = 15 / Math.max(20, Math.hypot(dx, dy));
    return { x: port.x + dx * t, y: port.y + dy * t };
  }
  const a = exit(start, first), b = exit(end, last);
  const path = new Path2D();
  path.moveTo(start.x, start.y);
  path.lineTo(a.x, a.y);
  path.bezierCurveTo(first.x, first.y, last.x, last.y, b.x, b.y);
  path.lineTo(end.x, end.y);
  return path;
}

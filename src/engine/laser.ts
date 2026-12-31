import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  FRAME_THICKNESS,
  LaserSegment,
  Point,
  RuntimePartState,
} from '../types/game';
import { trapdoorPose } from './geometry';
import { getPartDimensions } from './partCatalog';

interface RayHit {
  t: number;
  x: number;
  y: number;
  nx: number;
  ny: number;
  partId: string | null;
  partType: string | null;
  lens?: Point;
}

function raySegmentIntersect(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { t: number; nx: number; ny: number } | null {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const denom = dx * vy - dy * vx;
  if (Math.abs(denom) < 1e-8) return null;
  const wx = x1 - ox;
  const wy = y1 - oy;
  const t = (wx * vy - wy * vx) / denom;
  const u = (wx * dy - wy * dx) / denom;
  if (t > 0.5 && u >= 0 && u <= 1) {
    const len = Math.hypot(vx, vy) || 1;
    let nx = -vy / len;
    let ny = vx / len;
    if (nx * dx + ny * dy > 0) {
      nx = -nx;
      ny = -ny;
    }
    return { t, nx, ny };
  }
  return null;
}

function rayCircleIntersect(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  cx: number,
  cy: number,
  r: number
): { t: number; nx: number; ny: number } | null {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const t = (-b - sqrtD) / 2;
  if (t <= 0.5) return null;
  const hx = ox + dx * t;
  const hy = oy + dy * t;
  const len = Math.hypot(hx - cx, hy - cy) || 1;
  return { t, nx: (hx - cx) / len, ny: (hy - cy) / len };
}

function rayBoxIntersect(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  cx: number,
  cy: number,
  w: number,
  h: number,
  angle: number
): { t: number; nx: number; ny: number } | null {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const hw = w / 2;
  const hh = h / 2;
  const corners = [
    { x: cx + -hw * cos - -hh * sin, y: cy + -hw * sin + -hh * cos },
    { x: cx + hw * cos - -hh * sin, y: cy + hw * sin + -hh * cos },
    { x: cx + hw * cos - hh * sin, y: cy + hw * sin + hh * cos },
    { x: cx + -hw * cos - hh * sin, y: cy + -hw * sin + hh * cos },
  ];
  let best: { t: number; nx: number; ny: number } | null = null;
  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    const hit = raySegmentIntersect(ox, oy, dx, dy, a.x, a.y, b.x, b.y);
    if (hit && (!best || hit.t < best.t)) {
      best = hit;
    }
  }
  return best;
}

export const FOCAL_LENGTH = 140;

export function computeLasers(parts: RuntimePartState[], build = false): {
  segments: LaserSegment[];
  litSensorIds: Set<string>;
  heat: Point[];
} {
  const segments: LaserSegment[] = [];
  const litSensorIds = new Set<string>();
  const heat: Point[] = [];

  const frameMinX = FRAME_THICKNESS;
  const frameMaxX = BOARD_WIDTH - FRAME_THICKNESS;
  const frameMinY = FRAME_THICKNESS;
  const frameMaxY = BOARD_HEIGHT - FRAME_THICKNESS;

  const boardEdges: [number, number, number, number][] = [
    [frameMinX, frameMinY, frameMaxX, frameMinY],
    [frameMaxX, frameMinY, frameMaxX, frameMaxY],
    [frameMaxX, frameMaxY, frameMinX, frameMaxY],
    [frameMinX, frameMaxY, frameMinX, frameMinY],
  ];

  for (const emitter of parts) {
    const source = emitter.type;
    if (source !== 'flashlight' && source !== 'bulb' && source !== 'laser') continue;
    const warm = source !== 'laser';
    const isPowered = emitter.powered ?? emitter.props?.initiallyPowered ?? !warm;
    const preview = !isPowered && build && warm;
    if (!isPowered && !preview) continue;

    const dirSign = emitter.flipped ? -1 : 1;
    let dx = Math.cos(emitter.angle) * dirSign;
    let dy = Math.sin(emitter.angle) * dirSign;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;

    const offset = source === 'bulb' ? 44 : warm ? 48 : 38;
    let ox = emitter.x + dx * offset;
    let oy = emitter.y + dy * offset;
    let ignoreId: string | null = emitter.id;
    let lens: Point | undefined;

    for (let bounce = 0; bounce < 7; bounce++) {
      let best: RayHit | null = null;

      // Board boundaries
      for (const [x1, y1, x2, y2] of boardEdges) {
        const hit = raySegmentIntersect(ox, oy, dx, dy, x1, y1, x2, y2);
        if (hit && (!best || hit.t < best.t)) {
          best = {
            t: hit.t,
            x: ox + dx * hit.t,
            y: oy + dy * hit.t,
            nx: hit.nx,
            ny: hit.ny,
            partId: null,
            partType: 'wall',
          };
        }
      }

      // Check all parts
      for (const p of parts) {
        if (p.id === ignoreId || p.sheltered || p.popped || p.broken || p.spent || p.exited) continue;
        if (p.type === 'mouse_hole' || p.type === 'fuse' || p.type === 'pin' || p.type === 'pulley') continue;

        let hit: { t: number; nx: number; ny: number } | null = null;
        const dims = getPartDimensions(p.type, p.props);

        if (p.type === 'magnifier') {
          // Measure from the optical center, not the near rim. Moving the
          // glass sideways within the aperture keeps the focal spot steady.
          hit = rayCircleIntersect(ox, oy, dx, dy, p.x, p.y, 26);
          if (hit) hit.t = (p.x - ox) * dx + (p.y - oy) * dy;
        } else if (p.type === 'mirror') {
          const half = dims.width / 2;
          const cos = Math.cos(p.angle);
          const sin = Math.sin(p.angle);
          hit = raySegmentIntersect(
            ox,
            oy,
            dx,
            dy,
            p.x - cos * half,
            p.y - sin * half,
            p.x + cos * half,
            p.y + sin * half
          );
        } else if (
          p.type === 'sensor' ||
          p.type === 'rubber_ball' ||
          p.type === 'steel_ball' ||
          p.type === 'balloon' ||
          p.type === 'generator' ||
          p.type === 'motor' ||
          p.type === 'gerbil' ||
          p.type === 'bell'
        ) {
          hit = rayCircleIntersect(ox, oy, dx, dy, p.x, p.y, dims.radius ?? 22);
        } else if (p.type === 'rocket') {
          // Leave the short red match outside the opaque casing. A side-on
          // beam can reach the tail without shining through the rocket.
          hit = rayBoxIntersect(ox, oy, dx, dy, p.x + 5 * Math.sin(p.angle),
            p.y - 5 * Math.cos(p.angle), 28, dims.height - 10, p.angle);
        } else if (p.type === 'trapdoor') {
          const { center, angle } = trapdoorPose(p);
          hit = rayBoxIntersect(ox, oy, dx, dy, center.x, center.y, dims.width, dims.height, angle);
        } else if (p.type === 'seesaw') {
          hit = rayBoxIntersect(
            ox,
            oy,
            dx,
            dy,
            p.x,
            p.y - 16,
            dims.width,
            16,
            p.beamAngle ?? 0
          );
        } else if (p.type === 'chute') {
          // Approximate chute arc with 6 chord segments
          const flipSign = p.flipped ? -1 : 1;
          const cosA = Math.cos(p.angle);
          const sinA = Math.sin(p.angle);
          const R = 86;
          const lcx = 40 * flipSign;
          const lcy = -40;
          const steps = 6;
          for (let s = 0; s < steps; s++) {
            const t0 = Math.PI - (s / steps) * (Math.PI / 2);
            const t1 = Math.PI - ((s + 1) / steps) * (Math.PI / 2);
            const lx1 = (lcx + Math.cos(t0) * R * flipSign) * 1;
            const ly1 = lcy + Math.sin(t0) * R;
            const lx2 = (lcx + Math.cos(t1) * R * flipSign) * 1;
            const ly2 = lcy + Math.sin(t1) * R;
            const wx1 = p.x + lx1 * cosA - ly1 * sinA;
            const wy1 = p.y + lx1 * sinA + ly1 * cosA;
            const wx2 = p.x + lx2 * cosA - ly2 * sinA;
            const wy2 = p.y + lx2 * sinA + ly2 * cosA;
            const segHit = raySegmentIntersect(ox, oy, dx, dy, wx1, wy1, wx2, wy2);
            if (segHit && (!hit || segHit.t < hit.t)) {
              hit = segHit;
            }
          }
        } else {
          hit = rayBoxIntersect(
            ox,
            oy,
            dx,
            dy,
            p.x,
            p.y,
            dims.width,
            dims.height,
            p.angle
          );
        }

        if (hit && (!best || hit.t < best.t)) {
          best = {
            t: hit.t,
            x: ox + dx * hit.t,
            y: oy + dy * hit.t,
            nx: hit.nx,
            ny: hit.ny,
            partId: p.id,
            partType: p.type,
            lens: p.type === 'magnifier' ? { x: p.x, y: p.y } : undefined,
          };
        }
      }

      if (!best) break;

      const focused = !!lens && best.t >= FOCAL_LENGTH - 0.001;
      const hitReflect = !lens && best.partType === 'mirror';
      const hitSensor = !focused && (best.partType === 'sensor' || best.partType === 'solar_panel');
      const x2 = focused ? ox + dx * FOCAL_LENGTH : best.x;
      const y2 = focused ? oy + dy * FOCAL_LENGTH : best.y;
      segments.push({
        source,
        startsBeam: bounce === 0,
        x1: ox,
        y1: oy,
        x2, y2, preview, lens, focused,
        hitReflect,
        hitSensor,
      });

      if (focused) {
        if (!preview) heat.push({ x: x2, y: y2 });
        break;
      }

      if (best.lens) {
        lens = best.lens;
        ox = best.x;
        oy = best.y;
        ignoreId = best.partId;
        continue;
      }
      if (hitSensor && best.partId) {
        if (!preview) litSensorIds.add(best.partId);
        break;
      }
      if (lens) break; // An obstruction ahead of the focus leaves no hot spot.

      if (hitReflect) {
        const dot = dx * best.nx + dy * best.ny;
        dx = dx - 2 * dot * best.nx;
        dy = dy - 2 * dot * best.ny;
        const rLen = Math.hypot(dx, dy) || 1;
        dx /= rLen;
        dy /= rLen;
        // The next query skips this mirror, so both legs can share the
        // exact reflection point without a gap or an immediate self-hit.
        ox = best.x;
        oy = best.y;
        ignoreId = best.partId;
      } else {
        break;
      }
    }
  }

  return { segments, litSensorIds, heat };
}

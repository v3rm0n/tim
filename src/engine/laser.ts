import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  FRAME_THICKNESS,
  LaserSegment,
  PartLink,
  Point,
  RuntimePartState,
} from '../types/game';
import { placeCollider, rocketIgnitionCasing, worldColliders } from './collisionGeometry';
import type { ColliderGeometry } from '../parts/collider';
import { partModule } from '../parts/registry';
import { inReach, rocketTail } from './fire';
import { routeIds } from './linkTargets';

interface RayHit {
  t: number;
  x: number;
  y: number;
  nx: number;
  ny: number;
  partId: string | null;
  partType: string | null;
  lens?: Point;
  reflect?: boolean;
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

function rayColliderIntersect(ox: number, oy: number, dx: number, dy: number, shape: ColliderGeometry) {
  const { x, y, angle } = shape;
  if (shape.kind === 'circle') return rayCircleIntersect(ox, oy, dx, dy, x, y, shape.radius);
  const { halfWidth: w, halfHeight: h, rounding: r } = shape;
  if (!r) return rayBoxIntersect(ox, oy, dx, dy, x, y, 2 * w, 2 * h, angle);

  // The rounded cuboid is the union of two strips and four corner circles.
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const hits = [
    rayBoxIntersect(ox, oy, dx, dy, x, y, 2 * (w + r), 2 * h, angle),
    rayBoxIntersect(ox, oy, dx, dy, x, y, 2 * w, 2 * (h + r), angle),
  ];
  for (const cx of [-w, w]) {
    for (const cy of [-h, h]) {
      hits.push(rayCircleIntersect(ox, oy, dx, dy, x + cx * cos - cy * sin, y + cx * sin + cy * cos, r));
    }
  }
  let best: ReturnType<typeof rayBoxIntersect> = null;
  for (const hit of hits) if (hit && (!best || hit.t < best.t)) best = hit;
  return best;
}

export const FOCAL_LENGTH = 140;

export function computeLasers(parts: RuntimePartState[], build = false, links: PartLink[] = []): {
  segments: LaserSegment[];
  litSensorIds: Set<string>;
  heat: Point[];
} {
  const segments: LaserSegment[] = [];
  const litSensorIds = new Set<string>();
  const heat: Point[] = [];
  const guides = new Set(links.filter(link => link.type === 'rope').flatMap(routeIds));
  const solids = new Map<string, ColliderGeometry[]>();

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
        let shapes = solids.get(p.id);
        if (!shapes) {
          shapes = worldColliders(p, guides.has(p.id));
          solids.set(p.id, shapes);
        }

        let hit: { t: number; nx: number; ny: number } | null = null;
        let hitLens: Point | undefined;
        let reflect = false;
        const main = shapes[0];
        if (p.type === 'magnifier' && main?.kind === 'circle') {
          // The clear aperture lies inside the solid frame. Focus from
          // the optical center so an off-axis hit keeps the same focal plane.
          hit = rayCircleIntersect(ox, oy, dx, dy, main.x, main.y, main.radius - 4);
          if (hit) {
            hit.t = (main.x - ox) * dx + (main.y - oy) * dy;
            hitLens = { x: main.x, y: main.y };
          }
        } else if (main) {
          const mirror = partModule(p.type)?.reflectiveSurface?.(main);
          if (mirror) {
            const [a, b] = mirror;
            hit = raySegmentIntersect(ox, oy, dx, dy, a.x, a.y, b.x, b.y);
            reflect = !!hit;
          }
        }

        if (!hit) {
          const focus = lens && { x: ox + dx * FOCAL_LENGTH, y: oy + dy * FOCAL_LENGTH };
          const hulls = p.type === 'rocket' && focus && inReach(focus, rocketTail(p))
            ? [placeCollider(rocketIgnitionCasing(p), p, p.angle)] : shapes;
          for (const shape of hulls) {
            const candidate = rayColliderIntersect(ox, oy, dx, dy, shape);
            if (candidate && (!hit || candidate.t < hit.t)) hit = candidate;
          }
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
            lens: hitLens,
            reflect,
          };
        }
      }

      if (!best) break;

      const focused = !!lens && best.t >= FOCAL_LENGTH - 0.001;
      const hitReflect = !lens && !!best.reflect;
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

import type { Point, RuntimePartState } from '../types/game';
import { trapdoorPose } from './geometry';
import { getPartDimensions, PUNCH_REACH } from './partCatalog';
import { handlePosition } from './scissors';

import { box, circle, roundBox, type BoxCollider, type ColliderGeometry } from '../parts/collider';
import { isRegisteredPart, partModule } from '../parts/registry';

export const FIST_REST = 38;
const ROCKET_CASING_HALF_WIDTH = 14;

export function rocketHull(part: RuntimePartState): BoxCollider {
  const { width, height } = getPartDimensions('rocket', part.props);
  return box(part.triggered ? ROCKET_CASING_HALF_WIDTH : width / 2, height / 2);
}

// The exposed igniter is reachable from the side even while the rocket
// rests on its fins. Other rays still meet the solid hull.
export function rocketIgnitionCasing(part: RuntimePartState): BoxCollider {
  return box(ROCKET_CASING_HALF_WIDTH, rocketHull(part).halfHeight - 5, 0, -5);
}

/** Local solid geometry in board units. Compounds are ordered to match physics fixtures. */
export function partColliders(part: RuntimePartState, carriesRope = false): ColliderGeometry[] {
  const size = getPartDimensions(part.type, part.props);
  if (isRegisteredPart(part.type)) return [partModule(part.type).collider(size)];
  const { width, height, radius } = size;
  switch (part.type) {
    case 'cat':
    case 'mouse': {
      const corner = height * 0.3;
      return [roundBox(width * 0.4 - corner, height / 2 - corner, corner)];
    }
    case 'fishbowl': return [roundBox(width / 2 - 10, height / 2 - 10, 10)];
    case 'bulb':
    case 'solar_panel':
    case 'jack_box': return [roundBox(width / 2 - 5, height / 2 - 5, 5)];
    case 'rocket': return [rocketHull(part)];
    case 'brick_wall':
    case 'domino': return [box(width / 2, height / 2)];
    case 'flashlight': return [box(48, 18.5, 0, 3.5), box(11, 5, part.flipped ? 20 : -20, -19)];
    case 'rubber_ball': return [circle(radius ?? 20)];
    case 'steel_ball': return [circle(radius ?? 28)];
    case 'balloon': return [circle(radius ?? 24)];
    case 'chute': {
      const sign = part.flipped ? -1 : 1;
      // The running surface sits 12 units inside the brass rim. A steel
      // ball enters and leaves two grid steps from the center of the part.
      const end = height / 2 - 4;
      const bend = end - 20;
      const halfThickness = 5;
      const r = bend + height / 2 - 12 + halfThickness;
      const segments = 8;
      const point = (i: number) => {
        const t = i * Math.PI / (2 * segments);
        return { x: (bend - Math.cos(t) * r) * sign, y: -bend + Math.sin(t) * r };
      };
      const arc = Array.from({ length: segments }, (_, i) => {
        const a = point(i), b = point(i + 1);
        return box(Math.hypot(b.x - a.x, b.y - a.y) / 2, halfThickness,
          (a.x + b.x) / 2, (a.y + b.y) / 2, Math.atan2(b.y - a.y, b.x - a.x));
      });
      const run = (end - bend) / 2;
      return [
        box(halfThickness, run, point(0).x, -bend - run),
        ...arc,
        box(run, halfThickness, (bend + run) * sign, point(segments).y),
      ];
    }
    case 'seesaw': return [box(24, 14, 0, 12), box(width / 2, 8, 0, -16, part.beamAngle ?? 0)];
    case 'trampoline': return [box(60, 5, 0, -7), box(5, 17, -65, 2), box(5, 17, 65, 2)];
    case 'bellows': return [box(34, 20, 2, 1), box(14, 6, 48, 0), box(11, 7, -52, -14)];
    case 'boxing_glove': return [box(21, 21, -15), box(11, 15, -52), {
      ...roundBox(17, 12, 7), x: FIST_REST + PUNCH_REACH * (part.animProgress ?? 0),
    }];
    case 'spring': return [box(32, 24, 0, 6)];
    case 'candle': return [box(13, 26), box(20, 5, 0, 25)];
    case 'pulley': return carriesRope ? [circle(radius ?? 34)] : [];
    case 'magnifier':
    case 'generator':
    case 'windmill':
    case 'gear':
    case 'gerbil':
    case 'motor': return [circle(radius ?? 34)];
    case 'conveyor': return [box(width / 2, 15)];
    case 'bucket': return [box(37, 4, 0, 29), box(4, 22, -34, 4), box(4, 22, 34, 4)];
    case 'fan': return [box(24, 32)];
    case 'magnet': return [box(26, 28)];
    case 'switch': return [box(30, 10, 0, 6)];
    case 'trapdoor': return [box(width / 2, 8)];
    case 'laser': return [box(32, 16)];
    case 'sensor': return [circle(radius ?? 22)];
    case 'basket': return [box(width / 2, 6, 0, height / 2 - 6),
      box(6, height / 2, -width / 2 + 6), box(6, height / 2, width / 2 - 6)];
    case 'scissors': return [-1, 1].map(side => {
      const local = handlePosition({ ...part, x: 0, y: 0, angle: 0 }, side);
      return circle(12, local.x, local.y);
    });
    case 'pin':
    case 'eye_hook':
    case 'mouse_hole':
    case 'fuse': return [];
  }
}

/** Sensors follow their solid body and add no mass or physical obstruction. */
export function triggerCollider(type: RuntimePartState['type'], shapes: ColliderGeometry[]): ColliderGeometry | undefined {
  const [base, side] = shapes;
  if (!base) return;
  const module = partModule(type);
  if (module) return module.sensor?.(base);
  if (base.kind !== 'box') return;
  const top = base.y - base.halfHeight;
  switch (type) {
    case 'switch': return box(base.halfWidth - 8, 8, 0, top - 8);
    case 'spring': return box(base.halfWidth - 6, 9, 0, top - 3);
    case 'bucket': {
      if (side?.kind !== 'box') return;
      const rim = side.y - side.halfHeight - 1;
      return box(Math.abs(side.x) - side.halfWidth + 1, (top - rim) / 2, 0, (top + rim) / 2);
    }
    case 'basket': {
      if (side?.kind !== 'box') return;
      const rim = side.y - side.halfHeight + base.halfHeight;
      const floor = base.y + base.halfHeight - 4;
      return box(Math.abs(side.x) - side.halfWidth + 4, (floor - rim) / 2, 0, (floor + rim) / 2);
    }
  }
}

export function placeCollider(shape: ColliderGeometry, position: Point, angle: number, flipX = false): ColliderGeometry {
  const x = flipX ? -shape.x : shape.x;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return { ...shape, x: position.x + x * cos - shape.y * sin, y: position.y + x * sin + shape.y * cos,
    angle: angle + shape.angle };
}

export function worldColliders(part: RuntimePartState, carriesRope = false): ColliderGeometry[] {
  const shapes = partColliders(part, carriesRope);
  if (part.type === 'trapdoor') {
    const { center, angle } = trapdoorPose(part);
    return shapes.map(shape => placeCollider(shape, center, angle));
  }
  const flipX = part.flipped && (part.type === 'trampoline' || part.type === 'bellows' || part.type === 'boxing_glove');
  const angle = part.type === 'seesaw' || part.type === 'basket' || part.type === 'switch' ||
    part.type === 'bulb' || part.type === 'solar_panel' || part.type === 'jack_box' ||
    part.type === 'cat' || part.type === 'mouse' ? 0 : part.angle;
  return shapes.map(shape => placeCollider(shape, part, angle, flipX));
}

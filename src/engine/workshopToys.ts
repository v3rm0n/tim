import RAPIER from '@dimforge/rapier2d/rapier.js';
import { PPM, RuntimePartState } from '../types/game';
import { SHAFT_SPEED } from './drives';
import { projectedHalfHeight } from './geometry';
import { getPartDimensions, PART_CATALOG } from './partCatalog';

type Mover = { body: RAPIER.RigidBody };

// A foot needs support to take a step. Keep the last stride's velocity
// over a gap, on a spring flight or while dropping to another shelf.
function grounded(world: RAPIER.World, body: RAPIER.RigidBody, height: number) {
  const pos = body.translation();
  for (const foot of [0, -0.3, 0.3]) {
    const ray = new RAPIER.Ray({ x: pos.x + foot * height / PPM, y: pos.y }, { x: 0, y: 1 });
    if (world.castRay(ray, (height / 2 + 3) / PPM, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined, undefined, body)) return true;
  }
  return false;
}

function nearest(world: RAPIER.World, animal: RuntimePartState, parts: RuntimePartState[], type: 'mouse' | 'cat' | 'fishbowl', reach: number) {
  let target: RuntimePartState | undefined;
  for (const p of parts) {
    if (p.type !== type || p.sheltered || Math.abs(p.y - animal.y) > 54) continue;
    const dx = Math.abs(p.x - animal.x);
    if (dx > reach) continue;
    // Targets move freely. Only partitions and closed gates interrupt sight.
    const sight = new RAPIER.Ray({ x: animal.x / PPM, y: animal.y / PPM },
      { x: (p.x - animal.x) / PPM, y: (p.y - animal.y) / PPM });
    if (world.castRay(sight, 1, true, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS)) continue;
    target = p;
    reach = dx;
  }
  return target;
}

export function walk(world: RAPIER.World, animal: RuntimePartState, body: RAPIER.RigidBody, parts: RuntimePartState[], dt: number) {
  const v = body.linvel();
  const cat = animal.type === 'cat';
  const height = getPartDimensions(animal.type).height;
  if (!grounded(world, body, height) || v.y < -1) {
    if (cat) animal.triggered = false;
    return;
  }
  let speed = 0;
  if (cat) {
    const bowl = nearest(world, animal, parts, 'fishbowl', 360);
    const target = bowl ?? nearest(world, animal, parts, 'mouse', 520);
    animal.triggered = !!bowl && Math.abs(bowl.x - animal.x) <= 80;
    if (target) {
      animal.flipped = target.x < animal.x;
      if (!animal.triggered) speed = 2.45;
    }
  } else {
    // Once startled, the mouse commits to a direction even after losing
    // sight of the cat. This makes the landing on the next ledge predictable.
    if (!animal.triggered) {
      const threat = nearest(world, animal, parts, 'cat', 260);
      if (threat) {
        animal.triggered = true;
        animal.flipped = threat.x > animal.x;
      }
    }
    if (animal.triggered) speed = 3.65;
  }
  animal.powered = speed > 0;
  const target = speed * (animal.flipped ? -1 : 1);
  const x = v.x + (target - v.x) * Math.min(1, dt * (speed ? 28 : 12));
  if (Math.abs(x - v.x) > 0.001) body.setLinvel({ x, y: v.y }, true);
  if (speed) animal.spinAngle = (animal.spinAngle ?? 0) + Math.abs(v.x) * dt * (cat ? 6 : 8);
}

export function enterHole(hole: RuntimePartState, mouse: RuntimePartState) {
  return !hole.triggered && !mouse.sheltered && Math.abs(mouse.x - hole.x) < 22 &&
    Math.abs(mouse.y - hole.y - 10) < 22;
}

// The box stores a partial turn when the belt stops. Only a rider on the
// lid at the moment of release is launched, once per complete revolution.
export function windJack(box: RuntimePartState, dt: number, movers: Map<string, Mover>, parts: Map<string, RuntimePartState>) {
  // Give the lid and spring half a second to return, even if the drive stops.
  const stroke = Math.min(1, dt * 2);
  box.puffProgress = Math.max(0, (box.puffProgress ?? 0) - stroke);
  if (!box.powered) return false;
  const turn = (box.animProgress ?? 0) + dt * SHAFT_SPEED / (2 * Math.PI);
  box.animProgress = turn % 1;
  box.spinAngle = (box.spinAngle ?? 0) + (box.flipped ? -1 : 1) * dt * SHAFT_SPEED;
  if (turn < 1) return false;
  // The load will already have travelled one step when this frame is drawn.
  box.puffProgress = 1 - stroke;
  const { width, height } = PART_CATALOG.jack_box;
  for (const [id, { body }] of movers) {
    const p = parts.get(id)!;
    if (p.type === 'balloon' || !body.isDynamic() || p.popped || Math.abs(p.x - box.x) > width / 2) continue;
    const bottom = p.y + projectedHalfHeight(p);
    if (Math.abs(bottom - (box.y - height / 2)) > 6 || body.linvel().y < -1) continue;
    body.setLinvel({ x: box.flipped ? -4.2 : 4.2, y: -11.2 }, true);
    box.triggered = true;
  }
  return true;
}

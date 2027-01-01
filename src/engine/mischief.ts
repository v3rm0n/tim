import RAPIER from '@dimforge/rapier2d/rapier.js';
import { PPM, RuntimePartState, SimSoundEvent } from '../types/game';
import { PUNCH_REACH } from './partCatalog';
import { worldToLocal } from './geometry';
import { FIST_REST, partColliders } from './collisionGeometry';
import type { ColliderGeometry } from '../parts/collider';
import { rapierCollider } from './rapierCollider';

const PUFF_DURATION = 0.23;
export const MIN_STRIKE_SPEED = 0.85;
type Body = RAPIER.RigidBody;
type Moving = { body: Body; prevVx: number; prevVy: number };
type Machine = {
  part: RuntimePartState;
  button: Body;
  fist?: Body;
  elapsed: number;
  held: boolean;
  limit: number;
};

function position(p: RuntimePartState, x: number, y = 0) {
  const dx = p.flipped ? -x : x;
  return {
    x: (p.x + Math.cos(p.angle) * dx - Math.sin(p.angle) * y) / PPM,
    y: (p.y + Math.sin(p.angle) * dx + Math.cos(p.angle) * y) / PPM,
  };
}

// A resting weight supplies a small impulse every step. Measure the change
// in normal speed to distinguish a real strike, including a tumbling domino.
export function struck(world: RAPIER.World, target: Body, mover: Body, before?: Moving) {
  let hit = false;
  const mass = mover.mass();
  for (let n = 0; n < mover.numColliders(); n++) {
    world.contactPair(target.collider(0), mover.collider(n), contact => {
      if (!contact.numSolverContacts()) return;
      if (!before) { hit = true; return; }
      // A CCD bounce can separate before Rapier stores the final impulse.
      const normal = contact.normal();
      if (Math.abs(before.prevVx * normal.x + before.prevVy * normal.y) > MIN_STRIKE_SPEED) hit = true;
      let impulse = 0;
      for (let i = 0; i < contact.numContacts(); i++) impulse += contact.contactImpulse(i);
      if (impulse > MIN_STRIKE_SPEED * mass) hit = true;
    });
  }
  return hit;
}

export class Mischief {
  private machines: Machine[] = [];
  private mats: { part: RuntimePartState; body: Body }[] = [];
  readonly punched = new Set<number>();

  constructor(private world: RAPIER.World, private sound: (event: SimSoundEvent) => void) {}

  add(p: RuntimePartState) {
    const body = (shape: ColliderGeometry, moving = false) => {
      const pos = position(p, shape.x, shape.y);
      const desc = moving ? RAPIER.RigidBodyDesc.kinematicPositionBased() : RAPIER.RigidBodyDesc.fixed();
      const rigid = this.world.createRigidBody(desc.setTranslation(pos.x, pos.y).setRotation(p.angle + shape.angle));
      this.world.createCollider(rapierCollider(shape, false).setRestitution(0.08).setFriction(0.4), rigid);
      return rigid;
    };
    const shapes = partColliders(p);
    if (p.type === 'trampoline') {
      const [mat, ...feet] = shapes;
      this.mats.push({ part: p, body: body(mat) });
      for (const foot of feet) body(foot);
      return;
    }
    const glove = p.type === 'boxing_glove';
    body(shapes[0]);
    if (!glove) body(shapes[1]);
    const button = body(shapes[glove ? 1 : 2]);
    const fist = glove ? body(shapes[2], true) : undefined;
    this.machines.push({ part: p, elapsed: Infinity, held: false, limit: 1, button, fist });
    return fist;
  }

  // Read last step's contacts before moving any pistons. A chain of gloves
  // advances one real impact at a time, independent of placement order.
  advance(dt: number, movers: Iterable<Moving>) {
    if (!this.machines.length) return;
    const bodies = Array.from(movers, entry => entry.body);
    for (const m of this.machines) {
      const pressed = this.punched.has(m.button.handle) || bodies.some(b => struck(this.world, m.button, b));
      if (pressed && !m.held && m.elapsed >= 0.55) {
        m.elapsed = 0;
        m.limit = 1;
        this.sound(m.fist ? { type: 'punch' } : { type: 'puff' });
      }
      m.held = pressed;
    }
    this.punched.clear();
    for (const m of this.machines) {
      const { part, fist, elapsed } = m;
      if (!Number.isFinite(elapsed)) continue;
      m.elapsed += dt;
      part.triggered = elapsed < 0.55;
      if (!part.triggered) m.elapsed = Infinity;
      if (!fist) {
        part.powered = elapsed < PUFF_DURATION;
        part.puffProgress = Math.min(1, m.elapsed / PUFF_DURATION);
        part.animProgress = Math.max(0, Math.min(1, m.elapsed / 0.12, (0.55 - elapsed) / 0.32));
        continue;
      }
      const previous = part.animProgress ?? 0;
      let next = Math.max(0, Math.min(m.limit, m.elapsed / 0.18, (0.51 - elapsed) / 0.27));
      if (next > previous) {
        const start = fist.translation(), end = position(part, FIST_REST + PUNCH_REACH * next);
        // The moving collider pushes loose objects. A solid obstruction
        // stops extension and receives the punch instead of being crossed.
        const hit = this.world.castShape(start, part.angle,
          { x: end.x - start.x, y: end.y - start.y }, fist.collider(0).shape, 0, 1, false,
          RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
          undefined, undefined, fist);
        if (hit) {
          m.limit = next = previous + (next - previous) * hit.time_of_impact;
          const obstacle = hit.collider.parent();
          if (obstacle) this.punched.add(obstacle.handle);
        }
      }
      part.animProgress = next;
      fist.setNextKinematicTranslation(position(part, FIST_REST + PUNCH_REACH * next));
    }
  }

  // Only an incoming ball on the fabric side rebounds. The previous
  // velocity retains the approach speed that Rapier's contact just removed.
  bounce(dt: number, movers: Map<string, Moving>, states: Map<string, RuntimePartState>) {
    for (const { part, body } of this.mats) {
      part.animProgress = Math.max(0, (part.animProgress ?? 0) - dt * 4.8);
      const c = Math.cos(part.angle), s = Math.sin(part.angle);
      for (const [id, entry] of movers) {
        const ball = states.get(id)!;
        if (ball.type !== 'rubber_ball' && ball.type !== 'steel_ball') continue;
        const incoming = entry.prevVy * c - entry.prevVx * s;
        if (incoming < 0.6 || !struck(this.world, body, entry.body)) continue;
        const center = entry.body.translation();
        const local = worldToLocal(center.x * PPM, center.y * PPM, part);
        if (local.y >= -12 || Math.abs(local.x) > 60) continue;
        const speed = Math.min(15, incoming * 1.24 + 0.55);
        const along = entry.prevVx * c + entry.prevVy * s;
        entry.body.setLinvel({ x: along * c + speed * s, y: along * s - speed * c }, true);
        part.animProgress = 1;
        this.sound({ type: 'rebound', speed });
      }
    }
  }
}

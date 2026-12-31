import RAPIER from '@dimforge/rapier2d/rapier.js';
import { Point, PPM, RuntimePartState, SimSoundEvent } from '../types/game';
import { inReach, rocketTail } from './fire';
import { partColliders, rocketHull } from './collisionGeometry';
import { rapierCollider } from './rapierCollider';

type Fixture = { part: RuntimePartState; body: RAPIER.RigidBody };

/** A loose rocket launches along its nose axis at the instant of ignition.
 * Sweep the hull before moving so a thin shelf stops even a fast rocket.
 * Rapier handles pushing loose objects along the way. */
export class Rocketry {
  private rockets: Fixture[] = [];
  private walls = new Map<number, Fixture>();

  constructor(private world: RAPIER.World, private sound: (event: SimSoundEvent) => void) {}

  add(p: RuntimePartState, body: RAPIER.RigidBody) {
    const collider = this.world.createCollider(rapierCollider(partColliders(p)[0])
      .setFriction(0.45).setRestitution(0.12), body);
    if (p.type === 'rocket') this.rockets.push({ part: p, body });
    else this.walls.set(collider.handle, { part: p, body });
  }

  advance(dt: number, heat: Point[], pressed: Set<number>) {
    for (const { part, body } of this.rockets) {
      if (part.spent || part.exited) continue;
      const hull = body.collider(0);
      if (!part.triggered) {
        if (!heat.some(s => inReach(s, rocketTail(part)))) continue;
        body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
        // The fins support a sideways rocket. Sweep the narrower casing in
        // flight so sliding along the launch shelf doesn't count as a strike.
        hull.setShape(rapierCollider(rocketHull({ ...part, triggered: true })).shape);
        part.powered = part.triggered = true;
        this.sound({ type: 'launch' });
      }
      part.animProgress = (part.animProgress ?? 0) + dt;
      const travel = Math.min(540, 100 + 900 * part.animProgress) * dt / PPM;
      const delta = { x: Math.sin(part.angle) * travel, y: -Math.cos(part.angle) * travel };
      const start = body.translation();
      const hit = this.world.castShape(start, part.angle, delta, hull.shape, 0, 1, false,
        RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
        hull.collisionGroups(), undefined, body);
      if (hit) {
        const wall = this.walls.get(hit.collider.handle);
        if (wall) {
          this.walls.delete(hit.collider.handle);
          wall.part.broken = true;
          wall.part.burstAge = 0;
          this.world.removeRigidBody(wall.body);
          this.sound({ type: 'crumble' });
        } else {
          const obstacle = hit.collider.parent();
          if (obstacle) pressed.add(obstacle.handle);
          part.spent = true;
          part.powered = false;
          part.burstAge = 0;
          body.setEnabled(false);
          continue;
        }
      }
      body.setNextKinematicTranslation({ x: start.x + delta.x, y: start.y + delta.y });
    }
  }
}

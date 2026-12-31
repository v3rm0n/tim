import RAPIER from '@dimforge/rapier2d-compat';
import { Point, PPM, RuntimePartState, SimSoundEvent } from '../types/game';
import { inReach, rocketTail } from './fire';
import { getPartDimensions } from './partCatalog';

type Fixture = { part: RuntimePartState; body: RAPIER.RigidBody };

/** A loose rocket launches along its nose axis at the instant of ignition.
 * Sweep the hull before moving so a thin shelf stops even a fast rocket.
 * Rapier handles pushing loose objects along the way. */
export class Rocketry {
  private rockets: Fixture[] = [];
  private walls = new Map<number, Fixture>();
  private debris: RuntimePartState[] = [];

  constructor(private world: RAPIER.World, private sound: (event: SimSoundEvent) => void) {}

  add(p: RuntimePartState, body: RAPIER.RigidBody) {
    const { width, height } = getPartDimensions(p.type, p.props);
    const collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(
      width / (2 * PPM), height / (2 * PPM)
    ).setFriction(0.45).setRestitution(0.12), body);
    if (p.type === 'rocket') this.rockets.push({ part: p, body });
    else this.walls.set(collider.handle, { part: p, body });
  }

  advance(dt: number, heat: Point[], pressed: Set<number>) {
    for (const p of this.debris) p.burstAge = (p.burstAge ?? 0) + dt;
    for (const { part, body } of this.rockets) {
      if (part.spent || part.exited) continue;
      const hull = body.collider(0);
      if (!part.triggered) {
        if (!heat.some(s => inReach(s, rocketTail(part)))) continue;
        body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
        // The fins support a sideways rocket. Sweep the narrower casing in
        // flight so sliding along the launch shelf doesn't count as a strike.
        hull.setShape(new RAPIER.Cuboid(14 / PPM, hull.halfExtents().y));
        part.powered = part.triggered = true;
        this.sound({ type: 'launch' });
      }
      part.animProgress = (part.animProgress ?? 0) + dt;
      const travel = Math.min(540, 100 + 900 * part.animProgress) * dt / PPM;
      const delta = { x: Math.sin(part.angle) * travel, y: -Math.cos(part.angle) * travel };
      const start = body.translation();
      const hit = this.world.castShape(start, part.angle, delta, hull.shape, 0, 1, false,
        RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC, hull.collisionGroups(), undefined, body);
      if (hit) {
        const wall = this.walls.get(hit.collider.handle);
        if (wall) {
          this.walls.delete(hit.collider.handle);
          wall.part.broken = true;
          wall.part.burstAge = 0;
          this.debris.push(wall.part);
          this.world.removeRigidBody(wall.body);
          this.sound({ type: 'crumble' });
        } else {
          const obstacle = hit.collider.parent();
          if (obstacle) pressed.add(obstacle.handle);
          part.spent = true;
          part.powered = false;
          part.burstAge = 0;
          this.debris.push(part);
          body.setEnabled(false);
          continue;
        }
      }
      body.setNextKinematicTranslation({ x: start.x + delta.x, y: start.y + delta.y });
    }
  }
}

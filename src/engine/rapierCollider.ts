import RAPIER from '@dimforge/rapier2d/rapier.js';
import { PPM } from '../types/game';
import type { ColliderGeometry } from './collisionGeometry';

export function rapierCollider(shape: ColliderGeometry, offset = true) {
  let collider: RAPIER.ColliderDesc;
  if (shape.kind === 'circle') collider = RAPIER.ColliderDesc.ball(shape.radius / PPM);
  else if (shape.rounding) {
    collider = RAPIER.ColliderDesc.roundCuboid(shape.halfWidth / PPM, shape.halfHeight / PPM, shape.rounding / PPM);
  } else collider = RAPIER.ColliderDesc.cuboid(shape.halfWidth / PPM, shape.halfHeight / PPM);
  if (offset) collider.setTranslation(shape.x / PPM, shape.y / PPM).setRotation(shape.angle);
  return collider;
}

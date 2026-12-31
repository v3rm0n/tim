import type { Point } from '../types/game';

type LocalPose = Point & { angle: number };
export type BoxCollider = LocalPose & { kind: 'box'; halfWidth: number; halfHeight: number; rounding: number };
export type ColliderGeometry = BoxCollider | (LocalPose & { kind: 'circle'; radius: number });

export const box = (halfWidth: number, halfHeight: number, x = 0, y = 0, angle = 0): BoxCollider =>
  ({ kind: 'box', x, y, angle, halfWidth, halfHeight, rounding: 0 });
export const roundBox = (halfWidth: number, halfHeight: number, rounding: number): BoxCollider =>
  ({ ...box(halfWidth, halfHeight), rounding });
export const circle = (radius: number, x = 0, y = 0): ColliderGeometry => ({ kind: 'circle', radius, x, y, angle: 0 });

import { getSprite } from '../renderer/spriteAtlas';
import { box } from './collider';
import type { PartModule } from './definition';

export const mirror: PartModule<'mirror'> = {
  spec: {
    type: 'mirror', name: 'Mirror', width: 78, height: 16, shape: 'box',
    rotatable: true, flippable: false, snapDegrees: 15,
    description: 'Reflects laser beams precisely. Rotate to aim the beam.',
  },
  category: 'light',
  trayIndex: 3,
  collider: ({ width }) => box(width / 2, 7),
  restitution: 0.4,
  reflectiveSurface(solid) {
    if (solid.kind !== 'box') return;
    const { x, y, angle, halfWidth } = solid;
    const dx = Math.cos(angle) * halfWidth, dy = Math.sin(angle) * halfWidth;
    return [{ x: x - dx, y: y - dy }, { x: x + dx, y: y + dy }];
  },
  draw({ ctx, part, size: { width, height }, sprite }) {
    ctx.rotate(part.angle);
    const image = getSprite('mirror');
    if (image) sprite(image, -width / 2, -height / 2, width, height, 15);
  },
  drawMounts: (_size, { peg }) => peg(0, 5, 12),
  drawTrayIcon(ctx, image, width, height) {
    ctx.rotate(-0.46);
    const w = width * 1.05, h = height * 1.05;
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
  },
};

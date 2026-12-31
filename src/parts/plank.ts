import { plankSprite } from '../renderer/materials';
import { box } from './collider';
import type { PartModule } from './definition';

export const plank: PartModule<'plank'> = {
  spec: {
    type: 'plank', name: 'Plank', width: 180, height: 18, shape: 'box',
    rotatable: true, flippable: true, snapDegrees: 15,
    description: 'Adjust Length to extend both ends. Rotate the plank to make a ramp.',
  },
  category: 'structure',
  trayIndex: 0,
  collider: ({ width, height }) => box(width / 2, height / 2),
  restitution: 0.25,
  friction: 0.35,
  adjustableLength: true,
  draw({ ctx, part, size: { width, height }, sprite }) {
    ctx.rotate(part.angle);
    sprite(plankSprite(width), -width / 2, -height / 2, width, height, 26);
  },
  drawMounts: ({ width, height }, { pair }) => pair(width, height / 2),
  drawTrayIcon(ctx, image, width, _height, size) {
    ctx.rotate(-0.46);
    const w = width * 1.05, h = size * 0.22;
    ctx.transform(1, 0, 0.46, 1, 0, 0);
    ctx.fillStyle = '#966944';
    ctx.fillRect(-w / 2, -h / 2, w, h + size * 0.06);
    ctx.shadowColor = 'transparent';
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
  },
};

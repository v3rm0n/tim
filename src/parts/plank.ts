import type { Sprite } from '../renderer/lighting';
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
  drawTrayIcon(ctx, image, _width, _height, size) {
    ctx.scale(size / 100, size / 100);
    drawPlankIcon(ctx, image);
  },
};

export function drawPlankIcon(ctx: CanvasRenderingContext2D, image: Sprite) {
  // Project the planed face, end grain and long edge separately. The
  // depth goes straight down, even though the board recedes to the right.
  ctx.translate(-45, 13);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(66, -38);
  ctx.lineTo(90, -28);
  ctx.lineTo(90, -20);
  ctx.lineTo(24, 18);
  ctx.lineTo(0, 8);
  ctx.closePath();
  ctx.fillStyle = '#956a44';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  ctx.transform(1, 10 / 24, 0, 1, 0, 0);
  ctx.drawImage(image, 0, 0, 24, 8);
  ctx.fillStyle = '#70371040';
  ctx.fillRect(0, 0, 24, 8);
  ctx.restore();
  ctx.transform(1, -38 / 66, 0, 1, 24, 10);
  ctx.drawImage(image, 0, 0, 66, 8);
  ctx.fillStyle = '#814d2638';
  ctx.fillRect(0, 0, 66, 8);
  ctx.transform(1, 0, 1, 10 / 24 + 38 / 66, 0, 0);
  ctx.drawImage(image, 0, -24, 66, 24);
}

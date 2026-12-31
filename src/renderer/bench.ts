import { oval, paint, Pen, sheen } from './finishes';
import type { Sprite } from './lighting';
import { getSprite } from './spriteAtlas';

// The hub is cut from its housing so it can turn without rotating the
// casting, its screws, or the shadow under the feet.
export function drawHub(ctx: Pen, image: Sprite, x: number, y: number, radius: number,
  angle: number, sourceX: number, sourceY: number, sourceRadius: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(image, sourceX - sourceRadius, sourceY - sourceRadius, sourceRadius * 2, sourceRadius * 2,
    -radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

const springFrames = new Map<number, HTMLCanvasElement>();
let springFoot: HTMLCanvasElement | undefined;
export function springFrame(progress: number) {
  const coil = getSprite('spring');
  if (!coil) return null;
  // Follow the launch impulse with a damped rebound. Only the space
  // between the steel cap and the fixed oak foot changes.
  const travel = Math.round(14 * Math.sin(progress * Math.PI * 3) * progress);
  const cached = springFrames.get(travel);
  if (cached) return cached;
  const foot = springFoot ??= paint(74, 13, ctx => {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(coil, 0, 372, 490, 96, 0, 0, 74, 13);
  });
  const frame = paint(74, 62 - travel, ctx => {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(coil, 0, 63, 490, 310, 0, 8, 74, 41 - travel);
    ctx.drawImage(coil, 0, 0, 490, 64, 0, 0, 74, 8.25);
    ctx.drawImage(foot, 0, 49 - travel, 74, 13);
  });
  springFrames.set(travel, frame);
  return frame;
}

const switches = new Map<boolean, HTMLCanvasElement>();
export function switchFrame(pressed: boolean) {
  const part = getSprite('switch');
  if (!part) return null;
  const cached = switches.get(pressed);
  if (cached) return cached;
  const frame = paint(72, 36, ctx => {
    ctx.imageSmoothingQuality = 'high';
    // The top of the resting button is on the trigger plane. The neck
    // disappears behind the fixed casting when the button latches.
    const travel = pressed ? 12 : 0;
    const visible = 20.5 - travel;
    ctx.drawImage(part, 0, 0, 480, 136 * visible / 20.5, 0, travel, 72, visible);
    ctx.drawImage(part, 0, 134, 480, 114, 0, 20, 72, 16);

    oval(ctx, 36, 28, 3.6, 3.6, '#28211b');
    oval(ctx, 36, 28, 3, 3, sheen(ctx.createRadialGradient(35, 27, 0, 36, 28, 3),
      pressed ? ['#ecfff0', '#68ffb0', '#0a9363'] : ['#809088', '#364c43', '#192821']));
  });
  switches.set(pressed, frame);
  return frame;
}

let door: HTMLCanvasElement | undefined;
export function trapdoorFrame() {
  const part = getSprite('trapdoor');
  if (!part) return null;
  // The axis at (76, 88) must stay eight units from the hinge end.
  // Fit the brass plate and timber separately to register the pivot.
  return door ??= paint(100, 20, ctx => {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(part, 0, 0, 152, 176, 0, 0, 16, 20);
    ctx.drawImage(part, 152, 0, 648, 176, 16, 0, 84, 20);
  });
}

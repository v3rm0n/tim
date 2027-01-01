import { PUNCH_REACH } from '../engine/partCatalog';
import { RuntimePartState } from '../types/game';
import { type BakedSprite, brass, paint, Pen, rect, screw, sheen, steel } from './finishes';
import { LightPass, paintSprite, Sprite } from './lighting';
import { getSprite } from './spriteAtlas';

function bar(c: Pen, x: number, y: number, w: number, h: number, r: number, colors: string[]) {
  rect(c, x, y + 0.7, w, h, r, '#533821');
  rect(c, x, y, w, h, r, sheen(c.createLinearGradient(x, y, x, y + h), colors));
}

function glove(c: Pen, extension: number, mitt: Sprite, housing: Sprite, cap: Sprite) {
  const travel = PUNCH_REACH * extension;
  bar(c, -56 + extension * 5, -6, 32, 12, 3, steel);
  c.save();
  c.translate(-55 + extension * 5, 0);
  c.rotate(-Math.PI / 2);
  c.drawImage(cap, -16, -9, 32, 18);
  c.restore();
  c.drawImage(housing, -37, -22, 56, 44);
  bar(c, 12, -9, 9 + travel, 18, 3, steel);
  // Pairs of brass arms pivot on the pins behind the moving cuff.
  const length = travel + 9;
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = 7 + i * length / 4;
      const y = sign * (i % 2 ? 1 : -1) * (12 - extension * 5);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(-2 * y, length / 4));
      bar(c, -2.5, -2.5, Math.hypot(length / 4, 2 * y) + 5, 5, 2.5, brass);
      c.restore();
      screw(c, x, y, 2.1);
    }
  }
  c.drawImage(mitt, 8 + travel, -23, 57, 46);
}

function bellows(c: Pen, amount: number, body: Sprite, cap: Sprite) {
  // Work in texture coordinates. The two maple leaves rotate about the
  // brass nozzle while only the pleats between them collapse.
  bar(c, -55, -17 + amount * 4, 38, 7, 3, brass);
  c.drawImage(cap, -65, -22 + amount * 4, 26, 15);
  c.translate(-37, -30);
  c.scale(102 / body.width, 60 / body.height);
  const pivot = 328;
  const squeeze = amount * 0.59;
  const fold = new Path2D('M 12 51 L 316 97 L 316 149 L 12 192 Z');
  c.save();
  c.translate(0, 120 * squeeze);
  c.scale(1, 1 - squeeze);
  c.clip(fold);
  c.drawImage(body, 0, 0);
  c.restore();
  for (const sign of [-1, 1]) {
    c.save();
    c.translate(pivot, 120 + sign * (1 - squeeze) * 23);
    c.rotate(sign * amount * 0.085);
    c.translate(-pivot, -120 - sign * 23);
    c.clip(new Path2D(sign < 0
      ? 'M0 0 H315 V104 L0 56 Z'
      : 'M0 240 H315 V142 L0 185 Z'));
    c.drawImage(body, 0, 0);
    c.restore();
  }
  c.drawImage(body, 311, 0, 167, 240, 311, 0, 167, 240);
}

function trampoline(c: Pen, amount: number, mat: Sprite) {
  // The foot stays still. Each spring follows the underside of the
  // fabric at its own attachment, with maximum deflection in the middle.
  c.translate(-72, -17);
  c.scale(144 / mat.width, 40 / mat.height);
  const deflection = (x: number) => 47 * amount * (1 - ((x - 240) / 230) ** 2);
  c.drawImage(mat, 0, 90, 480, 60, 0, 90, 480, 60);
  for (const x of [109, 366]) {
    const dy = deflection(x);
    c.drawImage(mat, x - 40, 38, 80, 53, x - 40, 38 + dy, 80, 53 - dy);
  }
  for (let x = 0; x < 480; x += 6) {
    c.drawImage(mat, x, 0, 6, 39, x, deflection(x + 3), 6.25, 39);
  }
}

const frames = new Map<string, BakedSprite>();
export function drawMischief(ctx: Pen, part: RuntimePartState, pass: LightPass, elevated: boolean, icon: boolean) {
  const { type } = part;
  const t = part.animProgress ?? 0;
  const amount = type === 'trampoline' ? Math.cos((1 - t) * 2 * Math.PI) * t * t : t;
  const frame = Math.round(amount * 24);
  const key = type + frame;
  let sprite = frames.get(key);
  const half = type === 'trampoline' ? 72 : 66;
  const w = 2 * half + (type === 'boxing_glove' ? PUNCH_REACH : 0);
  if (!sprite) {
    // Wait for this assembly's own textures before caching its first frame.
    let draw: (c: Pen) => void;
    if (type === 'trampoline') {
      const mat = getSprite('trampoline');
      if (!mat) return;
      draw = c => trampoline(c, frame / 24, mat);
    } else {
      const cap = getSprite('cap');
      if (!cap) return;
      if (type === 'bellows') {
        const body = getSprite('bellows');
        if (!body) return;
        draw = c => bellows(c, frame / 24, body, cap);
      } else {
        const mitt = getSprite('mitt'), housing = getSprite('piston');
        if (!mitt || !housing) return;
        draw = c => glove(c, frame / 24, mitt, housing, cap);
      }
    }
    sprite = paint(w, 72, c => {
      c.translate(half, 36);
      draw(c);
    });
    frames.set(key, sprite);
  }
  ctx.rotate(part.angle);
  if (part.flipped) ctx.scale(-1, 1);
  paintSprite(ctx, sprite, -half, -36, w, 72, pass, 18, elevated, icon);
}

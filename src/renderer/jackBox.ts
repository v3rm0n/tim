import { RuntimePartState } from '../types/game';
import { drawHub } from './bench';
import { brass, oval, paint, Pen, rect, sheen } from './finishes';
import { LightPass, paintSprite } from './lighting';
import { getSprite } from './spriteAtlas';

let pieces: { body: HTMLCanvasElement; lid: HTMLCanvasElement; head: HTMLCanvasElement; coil: HTMLCanvasElement } | undefined;

function jackPieces() {
  if (pieces) return pieces;
  const sheet = getSprite('jackSheet'), spring = getSprite('spring');
  if (!sheet || !spring) return;
  return pieces = {
    body: paint(94, 68, c => {
      // Register the winding screw at (241, 217) with the belt axle. Fit
      // the striped foot separately so the brass wheel stays round.
      c.drawImage(sheet, 14, 78, 454, 227, 0, 0, 94, 49);
      c.drawImage(sheet, 14, 305, 454, 62, 0, 49, 94, 19);
    }),
    lid: paint(96, 12, c => {
      c.drawImage(sheet, 16, 404, 454, 55, 0, 0, 96, 12);
      c.fillStyle = '#fff3cb';
      c.fill(new Path2D('M37 4.5 H50 V2 L59 5.7 L50 9.4 V7 H37Z'));
    }),
    head: paint(60, 56, c => c.drawImage(sheet, 480, 119, 285, 264, 0, 0, 60, 56)),
    coil: paint(26, 34, c => c.drawImage(spring, 100, 63, 288, 310, 0, 0, 26, 34)),
  };
}

function ease(start: number, end: number, t: number) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

// The free end sweeps up toward the throw, then waits for the hat to retract.
export function jackPose(remaining = 0, flipped = false) {
  const direction = flipped ? -1 : 1;
  const t = 1 - remaining;
  const kick = 1 - Math.max(0, 1 - t / .25) ** 2;
  const swing = .94 * ease(.18, .4, t) - .14 * ease(.4, .52, t);
  const extension = ease(.18, .46, t) * (1 - ease(.6, .86, t));
  return {
    hingeX: direction * 42,
    angle: direction * (kick + swing) * (1 - ease(.68, 1, t)),
    lift: extension * (92 - 6 * ease(.46, .6, t)),
    tilt: direction * extension * .14 * Math.sin((t - .32) * 15),
  };
}

export function drawJackBody(ctx: Pen, state: RuntimePartState, pass: LightPass, elevated: boolean, icon: boolean) {
  const parts = jackPieces();
  if (!parts) return;
  paintSprite(ctx, parts.body, -47, -30, 94, 68, pass, 19, elevated, icon);
  if (pass !== 'cast') {
    const spin = state.spinAngle ?? 0;
    drawHub(ctx, parts.body, 0, 0, 5, spin, 188, 120, 20);
    const x = 8 * Math.sin(spin), y = -8 * Math.cos(spin);
    oval(ctx, x, y, 2.4, 2.4, '#76301a');
    oval(ctx, x, y, 1.8, 1.8, '#d83c1e');
    oval(ctx, x - .5, y - .7, .8, .6, '#ffce91');
  }
}

export function drawJackTop(ctx: Pen, state: RuntimePartState, pass: LightPass, elevated: boolean, icon: boolean) {
  const parts = jackPieces();
  if (!parts) return;
  const { hingeX, angle, lift, tilt } = jackPose(state.puffProgress, state.flipped);
  if (lift > 0) {
    ctx.save();
    // Both the spring and the rigid head disappear behind the front lip.
    ctx.translate(0, -27);
    ctx.beginPath();
    ctx.rect(-100, -125, 200, 125);
    ctx.clip();
    const collar = 50 - lift;
    if (collar < 0) paintSprite(ctx, parts.coil, -13, collar, 26, 1 - collar, pass, 14, elevated, icon);
    ctx.translate(0, collar);
    ctx.rotate(tilt);
    paintSprite(ctx, parts.head, -30, -50, 60, 56, pass, 17, elevated, icon);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(hingeX, -32);
  if (pass !== 'cast') rect(ctx, -3, 0, 6, 8, 2, sheen(ctx.createLinearGradient(-3, 0, 3, 0), brass));
  ctx.save();
  ctx.rotate(angle);
  if (state.flipped) ctx.scale(-1, 1);
  paintSprite(ctx, parts.lid, -90, -6, 96, 12, pass, 19, elevated, icon);
  ctx.restore();
  const pin = getSprite('fastener');
  if (pass !== 'cast' && pin) ctx.drawImage(pin, -4, -4, 8, 8);
  ctx.restore();
}

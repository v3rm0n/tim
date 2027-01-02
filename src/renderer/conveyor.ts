import { CONVEYOR_ROLLER_INSET } from '../engine/geometry';
import { BOARD_HEIGHT, BOARD_WIDTH, RuntimePartState } from '../types/game';
import { type BakedSprite, paint, Pen } from './finishes';
import { drawHub } from './bench';
import { getSprite } from './spriteAtlas';

// Each length has its own silhouette and shadow masks. Only the straight
// runs grow. Bearings stay centered on the two drive-belt attachment points.
const frames = new Map<number, BakedSprite>();
const radius = CONVEYOR_ROLLER_INSET;
let beltStrip: BakedSprite | undefined;

export function conveyorFrame(width: number) {
  const cached = frames.get(width);
  if (cached) return cached;
  const track = getSprite('conveyor');
  if (!track) return null;
  // Scale once so resizing only copies pixels, including both bearings.
  const cap = radius * 2;
  const inset = 192;
  const stripWidth = track.width * cap / inset;
  const strip = beltStrip ??= paint(stripWidth, cap, ctx => {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(track, 0, 4, track.width, 186, 0, 0, stripWidth, cap);
  });
  const frame = paint(width, cap, ctx => {
    const scale = strip.height / cap;
    const run = width - 2 * cap;
    const tileWidth = stripWidth - 2 * cap;
    for (const right of [false, true]) {
      ctx.save();
      if (right) {
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
      }
      // Meet at the same grain sample in the middle, even for short tracks.
      for (let x = 0; x < run / 2; x += tileWidth) {
        const span = Math.min(run / 2 - x, tileWidth);
        ctx.drawImage(strip, strip.height, 0, span * scale, strip.height, cap + x, 0, span, cap);
      }
      ctx.restore();
    }
    ctx.drawImage(strip, 0, 0, strip.height, strip.height, 0, 0, cap, cap);
    ctx.drawImage(strip, strip.width - strip.height, 0, strip.height, strip.height, width - cap, 0, cap, cap);
  });
  // Bound memory when scrubbing through lengths or importing custom builds.
  if (frames.size >= 24) frames.delete(frames.keys().next().value!);
  frames.set(width, frame);
  return frame;
}

export function drawConveyor(ctx: Pen, state: RuntimePartState, length: number,
  sprite: (image: BakedSprite, x: number, y: number, w: number, h: number) => void,
  surface: boolean, icon = false) {
  const width = Math.min(Math.hypot(BOARD_WIDTH, BOARD_HEIGHT), Math.max(90, length));
  const frame = conveyorFrame(width);
  if (!frame) return;
  ctx.rotate(state.angle);
  if (!icon) ctx.imageSmoothingQuality = 'medium';
  sprite(frame, -width / 2, -radius, width, radius * 2);
  if (!surface) return;

  // Fit a whole number of treads around the loop, including the end arcs.
  const spin = state.spinAngle ?? 0;
  const run = width - 2 * radius;
  const perimeter = 2 * run + 2 * Math.PI * 15.6;
  const pitch = perimeter / Math.round(perimeter / 10);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-width / 2 + 2.4, -15.6, width - 4.8, 31.2, 15.6);
  ctx.lineWidth = 3.2;
  ctx.setLineDash([2.5, pitch - 2.5]);
  ctx.lineDashOffset = -spin * 15.6;
  ctx.strokeStyle = '#100e0cd9';
  ctx.stroke();
  ctx.setLineDash([0.85, pitch - 0.85]);
  ctx.lineDashOffset += 1;
  ctx.strokeStyle = '#fff9e451';
  ctx.stroke();
  ctx.restore();

  for (const x of [-run / 2, run / 2]) {
    drawHub(ctx, frame, x, 0, 12.4, spin, (width / 2 + x) * 4, radius * 4, 12.4 * 4);
  }

  if (state.powered) {
    ctx.scale(state.flipped ? -1 : 1, 1);
    ctx.lineWidth = 2.1;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = '#39696c';
    for (const x of [-6, 0]) {
      ctx.beginPath();
      ctx.moveTo(x, -3.7);
      ctx.lineTo(x + 5, 0);
      ctx.lineTo(x, 3.7);
      ctx.stroke();
    }
  }
}

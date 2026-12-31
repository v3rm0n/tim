import { getLinkPortPos } from '../engine/geometry';
import { Point, RuntimePartState } from '../types/game';
import { interfaceColors } from '../interfaceColors';
import { castCord, roundCord } from './cord';
import { brass, oval, Pen, rect, sheen } from './finishes';
import { cableCurve, cablePath } from './linkGeometry';

type Lead = 'wire' | 'power';
const jacket = {
  wire: {
    width: 4.4,
    off: ['#142e2f', '#255151', '#427c79', '#88aea5'],
    on: ['#103933', '#087464', '#26a58d', '#88e6c6'],
  },
  power: {
    width: 5.3,
    off: ['#613812', '#a46019', '#d99932', '#f4c778'],
    on: ['#80450f', '#ce7b18', '#f6b634', '#ffe28c'],
  },
};

export function drawCable(ctx: Pen, type: Lead, from: RuntimePartState, to: RuntimePartState, time: number, switchesOff = false) {
  const start = getLinkPortPos(from, type), end = getLinkPortPos(to, type);
  const curve = cableCurve(start, end, from, to);
  const path = cablePath(curve);
  const active = type === 'wire' ? from.triggered : from.powered;
  const { width, off, on } = jacket[type];
  castCord(ctx, path, width, 9);
  const draw = () => {
    roundCord(ctx, path, width, active ? on : off);
    if (active) {
      // A glint travels beneath the sheen, leaving the jacket continuous.
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = width * 0.43;
      ctx.setLineDash([9, 55]);
      ctx.lineDashOffset = -time * 48;
      ctx.strokeStyle = type === 'wire' ? '#c1ffeec9' : '#fff8c6e0';
      ctx.stroke(path);
      ctx.restore();
    }
    if (switchesOff) {
      ctx.save();
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = interfaceColors.terracotta;
      ctx.stroke(path);
      ctx.restore();
    }

    // Swiveling strain reliefs sit on the housings, under the socket caps.
    const span = Math.hypot(end.x - start.x, end.y - start.y);
    if (span < 42) return;
    sleeve(ctx, start, curve.first, type);
    sleeve(ctx, end, curve.last, type);
  };
  return { path, draw };
}

function sleeve(ctx: Pen, port: Point, handle: Point, type: Lead) {
  const r = type === 'power' ? 9 : 7;
  const angle = Math.atan2(handle.y - port.y, handle.x - port.x);
  ctx.save();
  ctx.translate(port.x, port.y);
  ctx.rotate(angle);
  const light = Math.cos(angle) - 0.84 * Math.sin(angle) < 0 ? -4 : 4;
  const rubber = sheen(ctx.createLinearGradient(0, -light, 0, light),
    ['#161613', '#69665c', '#41403a', '#272521', '#100f0e']);
  rect(ctx, r - 4, -3.4, 13, 7.4, 2, '#291b1377');
  rect(ctx, r - 4, -3.5, 13, 7, 2, rubber);
  for (const x of [r + 3, r + 5.4]) {
    rect(ctx, x, -3.8, 1.65, 7.6, 0.8, rubber);
  }
  rect(ctx, r - 2, -4.4, 4.6, 8.8, 1, sheen(ctx.createLinearGradient(0, -light, 0, light), brass));
  ctx.restore();
}

// Both fittings use the same rolled brass bezel. The porcelain ring and
// green pilot distinguish a signal from the stamped bolt on a supply.
export function drawSocket(ctx: Pen, port: Point, type: Lead, active: boolean) {
  const power = type === 'power', r = power ? 10 : 7.4;
  ctx.save();
  ctx.translate(port.x, port.y);
  function disk(radius: number, color: string | CanvasGradient) {
    oval(ctx, 0, 0, radius, radius, color);
  }
  oval(ctx, 1, 1.5, r + 0.7, r + 0.7, '#321e1396');
  disk(r + 0.3, '#4e3822');
  disk(r, sheen(ctx.createLinearGradient(-r * 0.55, -r, r * 0.55, r), brass));
  disk(r - 1.45, '#412c17');
  if (active) {
    const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.9);
    glow.addColorStop(0, power ? '#ffb52e8a' : '#5cffce84');
    glow.addColorStop(1, power ? '#ffb52e00' : '#5cffce00');
    disk(r * 1.9, glow);
  }
  if (!power) disk(r - 1.9, sheen(ctx.createLinearGradient(-3, -5, 3, 5), ['#aba58e', '#fffce8', '#e3d8b8']));
  const lens = power ? r - 2 : r - 3.2;
  const glass = ctx.createRadialGradient(-lens * 0.28, -lens * 0.32, 0, 0, 0, lens);
  disk(lens, sheen(glass, power
    ? active ? ['#fff8c7', '#ffcf51', '#ae590d'] : ['#686357', '#37352e', '#191812']
    : active ? ['#e1fff4', '#61ffd0', '#0b826d'] : ['#569590', '#316462', '#133738']));
  if (power) {
    ctx.fillStyle = active ? '#4b2e0e' : '#ffd271';
    ctx.fill(new Path2D('M 2 -7 L -4.6 0.8 H -0.8 L -2 7 L 4.6 -0.8 H 0.8 Z'));
  }
  oval(ctx, -lens * 0.39, -lens * 0.5, lens * 0.27, lens * 0.14, '#ffffec99');
  ctx.restore();
}

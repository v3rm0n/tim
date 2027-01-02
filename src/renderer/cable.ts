import { senderPin, type Lead } from '../engine/connectors';
import { getLinkPortPos } from '../engine/geometry';
import { Point, RuntimePartState } from '../types/game';
import { interfaceColors } from '../interfaceColors';
import { castCord, roundCord } from './cord';
import { brass, Pen, rect, sheen } from './finishes';
import { cableCurve, cablePath } from './linkGeometry';

const jacket = {
  wire: {
    width: 4.4,
    off: ['#142e2f', '#255151', '#427c79', '#9ab9b1'],
    on: ['#266b67', '#5bb9ab', '#99efdb', '#e1fff5'],
  },
  power: {
    width: 5.5,
    off: ['#613812', '#a46019', '#d99932', '#f4c778'],
    on: ['#80450f', '#ce7b18', '#f6b634', '#ffe28c'],
  },
};

export function drawLead(ctx: Pen, type: Lead, path: Path2D, active: boolean, icon = false) {
  const { width, off, on } = jacket[type];
  if (active) {
    ctx.save();
    ctx.strokeStyle = type === 'wire' ? '#83ffe04d' : '#ffc43c38';
    ctx.lineWidth = width + 5;
    ctx.stroke(path);
    ctx.restore();
  }
  roundCord(ctx, path, width, active ? on : off, icon);
  if (type !== 'power' || icon) return;

  // Offset the weave across the lit and shaded sides of the gold braid.
  ctx.save();
  ctx.setLineDash([1.2, 2.2]);
  for (const [i, color] of ['#7f421d85', '#fff1b980'].entries()) {
    ctx.translate(-0.65, -0.75);
    ctx.lineDashOffset = -i * 1.65;
    ctx.lineWidth = width - 1.4 - i * 1.8;
    ctx.strokeStyle = color;
    ctx.stroke(path);
  }
  ctx.restore();
}

export function drawCable(ctx: Pen, type: Lead, from: RuntimePartState, to: RuntimePartState, time: number, switchesOff = false) {
  const pin = type === 'wire' ? senderPin(from) : undefined;
  const start = pin?.port ?? getLinkPortPos(from, type), end = getLinkPortPos(to, type);
  const curve = cableCurve(start, end, pin?.base ?? from, to);
  const path = cablePath(curve);
  const active = !!(type === 'wire' ? from.triggered : from.powered);
  const { width } = jacket[type];
  const span = Math.hypot(end.x - start.x, end.y - start.y);
  castCord(ctx, path, width, 9);
  const draw = () => {
    drawLead(ctx, type, path, active);
    if (active) {
      // A glint travels beneath the sheen, leaving the jacket continuous.
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = width * 0.43;
      ctx.setLineDash([9, 55]);
      ctx.lineDashOffset = -time * 48;
      ctx.strokeStyle = type === 'wire' ? '#eafff8ef' : '#fff8c6e0';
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
    if (span < 42) return;
    sleeve(ctx, start, curve.first, type, pin ? 2 : 9);
    if (type === 'power') sleeve(ctx, end, curve.last, type, 6);
  };
  // The signal wire emerges through the center of the porcelain ring.
  // Stop before the bend, along the rigid section of the painted path.
  const seat = pin && span >= 42 ? () => {
    const dx = curve.last.x - end.x, dy = curve.last.y - end.y;
    const reach = 13 / Math.max(20, Math.hypot(dx, dy));
    const contact = new Path2D();
    contact.moveTo(end.x, end.y);
    contact.lineTo(end.x + dx * reach, end.y + dy * reach);
    roundCord(ctx, contact, width, active ? jacket.wire.on : jacket.wire.off);
  } : undefined;
  return { path, draw, seat };
}

export const petrol = ['#1a4244', '#508988', '#b6d2c8', '#588e8c', '#386966', '#183e40'];
export const amber = ['#7b411d', '#dda44f', '#ffe8a6', '#e3ac56', '#ae661e', '#733916'];

function sleeve(ctx: Pen, port: Point, handle: Point, type: Lead, offset: number) {
  const angle = Math.atan2(handle.y - port.y, handle.x - port.x);
  ctx.save();
  ctx.translate(port.x, port.y);
  ctx.rotate(angle);
  const light = Math.cos(angle) - 0.84 * Math.sin(angle) < 0 ? -4 : 4;
  const finish = sheen(ctx.createLinearGradient(0, -light, 0, light), type === 'power' ? amber : petrol);
  rect(ctx, offset - 3, -3.1, 12, 7.6, 2, '#291b1377');
  rect(ctx, offset - 3, -3.5, 12, 7, 2, finish);
  for (const x of [offset + 3, offset + 5.6]) rect(ctx, x, -4, 1.7, 8, 0.8, finish);
  rect(ctx, offset - 1, -4.5, 3.4, 9, 1, sheen(ctx.createLinearGradient(0, -light, 0, light), brass));
  ctx.restore();
}

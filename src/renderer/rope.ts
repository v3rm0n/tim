import { PartLink, Point, RuntimePartState } from '../types/game';
import type { CordView } from '../engine/tethers';
import { bladeContact, ropePath } from '../engine/rope';
import { castCord, roundCord } from './cord';
import { brass, oval, Pen, rect, screw, sheen, steel } from './finishes';

const flax = ['#715333', '#ae8d60', '#dec69b', '#f9ebce'];

function drawCrank(ctx: Pen, hinge: Point, eye: Point) {
  ctx.save();
  ctx.translate(hinge.x, hinge.y);
  ctx.rotate(Math.atan2(eye.y - hinge.y, eye.x - hinge.x));
  const reach = Math.hypot(eye.x - hinge.x, eye.y - hinge.y);
  rect(ctx, -5, -5, reach + 10, 12, 5, '#503522');
  rect(ctx, -5, -6, reach + 10, 11, 5,
    sheen(ctx.createLinearGradient(0, -6, 0, 5), brass));
  rect(ctx, 10, -2.7, reach - 19, 5, 2.5, '#f9d99b');
  rect(ctx, 10, -3.1, reach - 19, 4.7, 2.4, '#79512e');
  rect(ctx, 11, -2, reach - 21, 3.2, 1.6, '#af7940');
  ctx.restore();
}

function eyelet(ctx: Pen, p: Point, next: Point, radius: number) {
  ctx.save();
  ctx.translate(p.x, p.y);
  oval(ctx, 0, 1, radius + 0.6, radius + 0.6, '#4b311e');
  oval(ctx, 0, 0, radius, radius, sheen(ctx.createLinearGradient(-3, -radius, 3, radius), brass));
  oval(ctx, 0, 0, radius * 0.57, radius * 0.57, '#52341e');
  ctx.rotate(Math.atan2(next.y - p.y, next.x - p.x));
  // Spliced eye with a short tail and three waxed bindings.
  rect(ctx, -1.6, -2, 11, 4, 2, flax[0]);
  rect(ctx, -1.2, -1.5, 10, 2.3, 1, flax[2]);
  rect(ctx, 5, 1, 13, 3, 1.4, flax[0]);
  rect(ctx, 6, 1, 11.6, 1.5, 0.7, flax[2]);
  for (let i = 0; i < 3; i++) {
    const x = radius + i * 2.35;
    rect(ctx, x, -3.8, 2.9, 8.7, 1.3, flax[0]);
    rect(ctx, x, -3.7, 2.25, 8, 1.1,
      sheen(ctx.createLinearGradient(0, -3.7, 0, 4.3), ['#987243', '#fff0cc', '#c7a576', '#674725']));
  }
  ctx.restore();
}

export function drawTwine(ctx: Pen, points: Point[], icon = false) {
  const cord = new Path2D();
  const grooves = new Path2D();
  const fibers = new Path2D();
  cord.moveTo(points[0].x, points[0].y);
  // Distance along the braid starts at the bucket knot. As the bucket
  // descends, the same twists travel around the rim with the wheel.
  let along = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    cord.lineTo(b.x, b.y);
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (!length) continue;
    const dx = (b.x - a.x) / length, dy = (b.y - a.y) / length;
    for (; along < length; along += 3.8) {
      const x = a.x + dx * along, y = a.y + dy * along;
      const u = dx * 1.35 - dy * 1.65, v = dy * 1.35 + dx * 1.65;
      grooves.moveTo(x - u, y - v);
      grooves.quadraticCurveTo(x + dx, y + dy, x + u, y + v);
      fibers.moveTo(x - u - dx, y - v - dy);
      fibers.quadraticCurveTo(x, y, x + u - dx, y + v - dy);
    }
    along -= length;
  }
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  if (!icon) castCord(ctx, cord, 4.3, 11);
  roundCord(ctx, cord, 4.3, flax, icon);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#70482796';
  ctx.stroke(grooves);
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = '#fff6dbbd';
  ctx.stroke(fibers);
  ctx.restore();
  return cord;
}

export function drawRopeCoil(ctx: Pen) {
  const points: Point[] = [];
  // Wind out to the bottom of the coil, then curl the loose end up.
  for (let i = 0; i <= 144; i++) {
    const angle = i * Math.PI / 24;
    const radius = 6 + i / 10;
    points.push({ x: 25 + radius * Math.sin(angle), y: 25 + radius * Math.cos(angle) });
  }
  points.push({ x: 37, y: 45.4 }, { x: 43, y: 44.5 }, { x: 47, y: 42 }, { x: 51, y: 36 });
  drawTwine(ctx, points, true);
  looseTip(ctx, points);
}

function looseTip(ctx: Pen, path: Point[]) {
  const tip = path[path.length - 1], prev = path[path.length - 2];
  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.rotate(Math.atan2(tip.y - prev.y, tip.x - prev.x));
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-2, i);
    ctx.quadraticCurveTo(3, i, 6 - i, i * 4);
    ctx.strokeStyle = i ? flax[1] : flax[2];
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRope(
  ctx: Pen, source: RuntimePartState, target: RuntimePartState, wheels: RuntimePartState[], link: PartLink,
  cord?: CordView, blades: RuntimePartState[] = []
) {
  const rest = !cord || target.type === 'trapdoor' ? ropePath(source, target, wheels, link) : undefined;
  const points = cord?.points ?? rest!.points;
  const tail = cord?.tail;
  const hinge = rest?.hinge;
  const end = tail ? tail[0] : points[points.length - 1];
  if (hinge) {
    drawCrank(ctx, hinge, end);
  } else if (target.type === 'bell' || target.type === 'bulb') {
    const x = end.x;
    rect(ctx, x - 2.8, end.y, 5.6, target.y - end.y, 2,
      sheen(ctx.createLinearGradient(x - 3, 0, x + 3, 0), steel));
    rect(ctx, x - 5, target.y - 28, 10, 8, 2,
      sheen(ctx.createLinearGradient(x - 5, 0, x + 5, 0), brass));
  }
  const path = drawTwine(ctx, points);
  if (cord?.looseEnd) looseTip(ctx, points);
  if (tail) {
    drawTwine(ctx, tail);
    looseTip(ctx, points);
    looseTip(ctx, tail);
  }
  // Return the fittings for the surface pass, above the sprites.
  const draw = () => {
    ctx.save();
    if (hinge) {
      oval(ctx, hinge.x, hinge.y, 7, 7, '#5e4028');
      oval(ctx, hinge.x, hinge.y, 6.4, 6.4, sheen(ctx.createLinearGradient(
        hinge.x - 3, hinge.y - 6, hinge.x + 3, hinge.y + 6), steel));
      screw(ctx, hinge.x, hinge.y, 4.6, true);
    }
    if (!cord?.looseEnd) eyelet(ctx, end, tail ? tail[1] : points[points.length - 2], hinge ? 6.6 : 4.8);
    for (const blade of blades) {
      const hit = bladeContact(blade, points);
      if (!hit) continue;
      ctx.beginPath();
      ctx.arc(hit.point.x, hit.point.y, 6, 0, Math.PI * 2);
      ctx.strokeStyle = '#206e65';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#bef4d6aa';
      ctx.fill();
    }
    eyelet(ctx, points[0], points[1], 4.9);
    ctx.restore();
  };
  return { path, draw };
}

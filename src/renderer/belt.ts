import { Pen } from './finishes';
import { castCord, roundCord } from './cord';
import { beltLoop, Shaft } from './linkGeometry';

const rubber = ['#191817', '#302f2e', '#454440', '#686660'];
const thickness = 4.3;

// Only the long shadow falls behind the machines. The rubber runs across
// the face of the hubs, just under the runner in the gerbil wheel.
export function drawBelt(ctx: Pen, a: Shaft, b: Shaft, angle: number, icon = false) {
  const loop = beltLoop(a, b);
  if (!loop) return;
  const { path, length } = loop;
  if (icon) {
    roundCord(ctx, path, thickness * 0.72, rubber, true);
    return;
  }
  castCord(ctx, path, thickness, 16);
  const draw = () => {
    roundCord(ctx, path, thickness, rubber);
    // Shallow paired mold lines travel with the driving shaft. Fit a
    // whole number around the loop so the join never jumps as it turns.
    const pitch = length / Math.max(1, Math.round(length / 76));
    ctx.save();
    ctx.setLineDash([1.2, 1.8, 1.2, pitch - 4.2]);
    ctx.lineDashOffset = -angle * a.radius;
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = '#0c0b0999';
    ctx.stroke(path);
    ctx.lineDashOffset += 0.9;
    ctx.strokeStyle = '#e5d7b967';
    ctx.stroke(path);
    ctx.restore();
  };
  return { path, draw };
}

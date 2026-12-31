import { Pen } from './finishes';

// Cast onto the board before painting any of the hardware. Shadow offsets
// are in device pixels, whereas the stroke and its highlights are in board units.
export function castCord(ctx: Pen, path: Path2D, width: number, height: number) {
  const scale = Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
  ctx.save();
  ctx.shadowOffsetX = scale * height * 0.84;
  ctx.shadowOffsetY = scale * height;
  ctx.shadowBlur = scale * height * 0.56;
  ctx.shadowColor = '#43261463';
  ctx.lineWidth = width;
  ctx.strokeStyle = '#38281f';
  ctx.stroke(path);
  ctx.restore();
}

export function roundCord(ctx: Pen, path: Path2D, width: number, colors: readonly string[], icon = false) {
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  if (!icon) {
    const scale = Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
    ctx.shadowOffsetX = scale * 1.6;
    ctx.shadowOffsetY = scale * 2.2;
    ctx.shadowBlur = scale * 2.6;
    ctx.shadowColor = '#301e1270';
  }
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = width;
  ctx.stroke(path);
  ctx.shadowColor = 'transparent';
  // Decreasing, eccentric strokes keep the lit edge facing the window,
  // even where the cord doubles back around a hub.
  for (const [i, fraction] of [0.82, 0.56, 0.21].entries()) {
    ctx.translate(-width * 0.046, -width * 0.055);
    ctx.strokeStyle = colors[i + 1];
    ctx.lineWidth = width * fraction;
    ctx.stroke(path);
  }
  ctx.restore();
}

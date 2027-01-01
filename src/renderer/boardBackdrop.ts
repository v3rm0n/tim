import { BOARD_HEIGHT, BOARD_WIDTH, FRAME_THICKNESS, PEG_SPACING } from '../types/game';
import { holeX, holeY } from './pegGrid';
import { veneer } from './wood';

interface TitleSpace {
  width: number;
  height: number;
  compact: boolean;
}

let cache: HTMLCanvasElement | undefined;
let cacheKey = '';

export function getPegboardBackdrop(targetPixelW = 2560, targetPixelH = 1440, title?: TitleSpace) {
  // The compact picker can be portrait. Gameplay always uses the registered 16:9 grid.
  const compact = title?.compact;
  const W = compact ? title.width : BOARD_WIDTH;
  const H = compact ? title.height : BOARD_HEIGHT;
  const F = compact ? 11 : FRAME_THICKNESS;
  const w = Math.max(W, Math.min(3840, Math.round(targetPixelW)));
  const h = Math.max(H, Math.min(2160, Math.round(targetPixelH)));
  const key = `${w}:${h}:${W}:${H}:${title ? 'menu' : 'board'}`;
  if (cache && key === cacheKey) return cache;

  const canvas = document.createElement('canvas');
  paintPegboard(canvas, w, h, { width: W, height: H, rail: F, compact });
  cache = canvas;
  cacheKey = key;
  return canvas;
}

// Keep the holes under the machine fixed while the wood extends behind
// the desktop tray or both phone rails. Measure the fitted field, never its zoomed canvas.
export function paintWorkshopBackdrop(canvas: HTMLCanvasElement, frame: DOMRect, field: DOMRect, dpr: number) {
  const scale = BOARD_WIDTH / field.width;
  const W = frame.width * scale;
  const H = frame.height * scale;
  const x = (field.left - frame.left) * scale;
  const y = (field.top - frame.top) * scale;
  const w = Math.round(Math.max(W, Math.min(3840, frame.width * dpr)));
  const h = Math.round(Math.max(H, Math.min(2160, frame.height * dpr)));
  // Only phones have controls on the left, with a six-pixel gutter.
  const rail = x > 0 ? 5 * scale : FRAME_THICKNESS;
  // The phone surround also covers the caption and home indicator. Its
  // inner lip must meet the physics floor where objects and shadows stop.
  const bottom = x > 0 ? H - (y + BOARD_HEIGHT - FRAME_THICKNESS) : rail;
  paintPegboard(canvas, w, h, { width: W, height: H, rail, bottom, offsetX: x, offsetY: y });
  return {
    canvas, railPx: rail / scale, bottomPx: bottom / scale,
    x: x * w / W, y: y * h / H, width: BOARD_WIDTH * w / W, height: BOARD_HEIGHT * h / H,
  };
}

export type WorkshopBackdrop = ReturnType<typeof paintWorkshopBackdrop>;

function pegAxis(first: number, size: number, rail: number, farRail = rail) {
  const start = first - Math.floor((first - rail - 8) / PEG_SPACING) * PEG_SPACING;
  const count = Math.floor((size - farRail - 8 - start) / PEG_SPACING) + 1;
  return Array.from({ length: count }, (_, i) => start + i * PEG_SPACING);
}

interface BoardLayout {
  width: number;
  height: number;
  rail: number;
  bottom?: number;
  compact?: boolean;
  offsetX?: number;
  offsetY?: number;
}

function paintPegboard(canvas: HTMLCanvasElement, w: number, h: number, layout: BoardLayout) {
  const { width: W, height: H, rail: F, bottom = F, compact, offsetX = 0, offsetY = 0 } = layout;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const scale = w / W;
  ctx.scale(scale, h / H);

  // The window lights the left side of the board. Broad shadows fall across
  // the top right and lower left, with a much smaller contact seam at the rails.
  const cream = ctx.createLinearGradient(0, 0, W * 0.7, H);
  cream.addColorStop(0, '#fff6e8');
  cream.addColorStop(0.52, '#f7ecdd');
  cream.addColorStop(1, '#f2e7d8');
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, W, H);
  function pool(x: number, y: number, rx: number, ry: number, color: string) {
    ctx.save();
    ctx.translate(x * W, y * H);
    ctx.scale(rx * W, ry * H);
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    wash.addColorStop(0, color);
    wash.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = wash;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  pool(0.81, -0.02, 0.4, 0.51, '#65452f62');
  pool(0.04, 1.05, 0.41, 0.46, '#6b46354e');
  pool(0.9, 0.96, 0.35, 0.39, '#fff4dd60');
  pool(0.28, 0.2, 0.42, 0.56, '#fff9ef87');

  function grain(tile: ReturnType<typeof veneer>, width: number, height: number) {
    ctx.save();
    ctx.scale(1 / scale, 1 / scale);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
    ctx.fillRect(0, 0, width * scale, height * scale);
    ctx.restore();
  }
  grain(veneer(480, 210, scale, 8), W, H);

  // Each recess has a dark upper edge, visible end grain and a thin lower lip.
  const pitch = compact ? 22 : PEG_SPACING;
  const columns = compact
    ? Array.from({ length: Math.floor((W - 2 * F) / pitch) }, (_, i) => F + (i + 0.5) * pitch)
    : pegAxis(holeX[0] + offsetX, W, F);
  const rows = compact
    ? Array.from({ length: Math.floor((H - 2 * F) / pitch) }, (_, i) => F + (i + 0.5) * pitch)
    : pegAxis(holeY[0] + offsetY, H, F, bottom);
  const r = compact ? 2.45 : 3.35;
  for (const y of rows) {
    for (const x of columns) {
      ctx.beginPath();
      ctx.arc(x + 0.26, y + 0.58, r + 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#fffdf5d9';
      ctx.fill();
      const cut = ctx.createRadialGradient(x + 0.9, y + 1.15, 0.2, x, y, r);
      cut.addColorStop(0, '#987658');
      cut.addColorStop(0.55, '#785b44');
      cut.addColorStop(0.82, '#5e4331');
      cut.addColorStop(1, '#937356');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = cut;
      ctx.fill();
    }
  }

  const oak = veneer(580, 64, scale, 31);
  // Each miter joins the thicknesses of its two adjacent rails.
  const rails = [F, F, bottom, F];
  for (let side = 0; side < 4; side++) {
    const thickness = rails[side];
    const start = rails[(side + 3) % 4];
    const finish = rails[(side + 1) % 4];
    ctx.save();
    ctx.translate(side === 1 || side === 2 ? W : 0, side > 1 ? H : 0);
    ctx.rotate((side * Math.PI) / 2);
    const length = side % 2 ? H : W;
    const shaded = side === 0 || side === 3;
    const end = shaded ? F * 0.86 : F * 0.24;
    const seam = ctx.createLinearGradient(0, thickness, 0, thickness + end);
    seam.addColorStop(0, shaded ? '#40210dc4' : '#71462044');
    seam.addColorStop(0.18, shaded ? '#4d2e1861' : '#71462019');
    seam.addColorStop(0.6, shaded ? '#55331733' : '#71462009');
    seam.addColorStop(1, '#55331700');
    ctx.fillStyle = seam;
    ctx.fillRect(start, thickness, length - start - finish, end);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.lineTo(length - finish, thickness);
    ctx.lineTo(start, thickness);
    ctx.closePath();
    ctx.clip();
    const rail = ctx.createLinearGradient(0, 0, 0, thickness);
    rail.addColorStop(0, shaded ? '#f5e1c6' : '#a58462');
    rail.addColorStop(0.09, shaded ? '#e7ccaa' : '#d3b38f');
    rail.addColorStop(0.8, shaded ? '#dcb994' : '#e5c7a6');
    rail.addColorStop(0.89, shaded ? '#d9b791' : '#ecd1b0');
    rail.addColorStop(0.96, shaded ? '#b79069' : '#fae4c8');
    rail.addColorStop(1, shaded ? '#825536' : '#cda882');
    ctx.fillStyle = rail;
    ctx.fillRect(0, 0, length, thickness);
    ctx.save();
    ctx.translate(0, -side * 12);
    grain(oak, length, thickness + side * 12);
    ctx.restore();
    const shade = ctx.createLinearGradient(0, 0, length, 0);
    shade.addColorStop(0, '#65411f29');
    shade.addColorStop(0.38, '#fff5db35');
    shade.addColorStop(1, '#60402530');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, length, thickness);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#55321b94';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(start, thickness);
    ctx.stroke();
    ctx.strokeStyle = '#fff3d3cc';
    ctx.beginPath();
    ctx.moveTo(length, 0);
    ctx.lineTo(length - finish, thickness);
    ctx.stroke();
    ctx.restore();
  }
}

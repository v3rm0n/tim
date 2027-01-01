import { BOARD_HEIGHT, BOARD_WIDTH, FRAME_THICKNESS, PEG_SPACING } from '../types/game';
import { desktopGrid, holeRadius, holeX, holeY, type PegGrid, titleGrid, titleRail } from './pegGrid';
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
  const F = compact ? 11 : title ? titleRail : FRAME_THICKNESS;
  const w = Math.max(W, Math.min(3840, Math.round(targetPixelW)));
  const h = Math.max(H, Math.min(2160, Math.round(targetPixelH)));
  const key = `${w}:${h}:${W}:${H}:${F}`;
  if (cache && key === cacheKey) return cache;

  const canvas = document.createElement('canvas');
  paintPegboard(canvas, w, h, { width: W, height: H, rail: F, compact, holes: title && !compact ? titleGrid : undefined });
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
  const grid = x > 0 ? undefined : desktopGrid(W, y);
  paintPegboard(canvas, w, h, { width: W, height: H, rail, bottom, offsetX: x, offsetY: y,
    holes: grid?.holes, radius: grid?.radius });
  return {
    canvas, mounts: grid?.mounts, railPx: rail / scale, bottomPx: bottom / scale,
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
  holes?: PegGrid;
  radius?: number;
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

  const cream = ctx.createLinearGradient(0, 0, W * 0.28, H);
  cream.addColorStop(0, '#f6ede1');
  cream.addColorStop(0.52, '#f2e9d8');
  cream.addColorStop(1, '#eee1d0');
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, W, H);

  function grain(tile: ReturnType<typeof veneer>, width: number, height: number) {
    ctx.save();
    ctx.scale(1 / scale, 1 / scale);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
    ctx.fillRect(0, 0, width * scale, height * scale);
    ctx.restore();
  }
  grain(veneer(480, 210, scale, 10), W, H);

  // Each recess has a dark upper edge, visible end grain and a thin lower lip.
  const pitch = 22;
  const compactAxis = (size: number) =>
    Array.from({ length: Math.floor((size - 2 * F) / pitch) }, (_, i) => F + (i + 0.5) * pitch);
  const columns = compact ? compactAxis(W) : layout.holes?.holeX ?? pegAxis(holeX[0] + offsetX, W, F);
  const rows = compact ? compactAxis(H) : layout.holes?.holeY ?? pegAxis(holeY[0] + offsetY, H, F, bottom);
  const r = compact ? 2.45 : layout.radius ?? holeRadius;
  for (const y of rows) {
    for (const x of columns) {
      ctx.beginPath();
      ctx.arc(x + 0.26, y + 0.58, r + 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#fffdf5b8';
      ctx.fill();
      const cut = ctx.createRadialGradient(x + 0.9, y + 1.15, 0.2, x, y, r);
      cut.addColorStop(0, '#88694f');
      cut.addColorStop(0.55, '#735842');
      cut.addColorStop(0.82, '#5e4331');
      cut.addColorStop(1, '#937356');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = cut;
      ctx.fill();
    }
  }

  const oak = veneer(720, 72, scale, 40);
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
    const end = shaded ? F * 0.68 : F * 0.22;
    const seam = ctx.createLinearGradient(0, thickness, 0, thickness + end);
    seam.addColorStop(0, shaded ? '#40210dc4' : '#71462044');
    seam.addColorStop(0.16, shaded ? '#4d2e1859' : '#71462019');
    seam.addColorStop(0.64, shaded ? '#55331739' : '#71462009');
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
    rail.addColorStop(0.09, shaded ? '#e9d1b3' : '#d4b28d');
    rail.addColorStop(0.8, shaded ? '#dbba96' : '#e3c39c');
    rail.addColorStop(0.89, shaded ? '#d1ab83' : '#ecd1b0');
    rail.addColorStop(0.96, shaded ? '#b79069' : '#fae4c8');
    rail.addColorStop(1, shaded ? '#825536' : '#cda882');
    ctx.fillStyle = rail;
    ctx.fillRect(0, 0, length, thickness);
    ctx.save();
    ctx.translate(0, -side * 12);
    grain(oak, length, thickness + side * 12);
    ctx.restore();
    const shade = ctx.createLinearGradient(0, 0, length, 0);
    shade.addColorStop(0, shaded ? '#fff5db25' : '#60402512');
    shade.addColorStop(1, shaded ? '#60402520' : '#fff5db0f');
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

  // Two soft diagonal edges of one patch of sunlight. Carry them across
  // the miters and holes so the rails and the board share a light source.
  const slope = 1.32;
  const span = (W + H * slope) / (1 + slope * slope);
  const windowShade = ctx.createLinearGradient(0, H, span, H - slope * span);
  windowShade.addColorStop(0.13, '#543a252c');
  windowShade.addColorStop(0.16, '#543a251a');
  windowShade.addColorStop(0.19, '#543a2500');
  windowShade.addColorStop(0.72, '#48392200');
  windowShade.addColorStop(0.755, '#48392217');
  windowShade.addColorStop(0.785, '#48392227');
  ctx.fillStyle = windowShade;
  ctx.fillRect(0, 0, W, H);
}

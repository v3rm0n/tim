import { bakeSprite, type BakedSprite, type Pen } from './finishes';
import { BOARD_HEIGHT, BOARD_WIDTH } from '../types/game';

export type Sprite = HTMLImageElement | BakedSprite;
export type LightPass = 'cast' | 'surface' | 'both';

interface Shadow {
  contact: BakedSprite;
  sun: BakedSprite;
  ambient: BakedSprite;
  width: number;
  height: number;
}

const cache = new WeakMap<Sprite, Shadow>();
const padding = 22;

// Bake just the alpha silhouettes. Canvas shadow offsets are in device
// pixels, so applying them on the main canvas would change depth at 2x.
function masks(img: Sprite, w: number, h: number): Shadow {
  const cached = cache.get(img);
  if (cached) return cached;
  // The same timber surface is also used for very short shelves. Give
  // it a stable mask size regardless of which level is visited first.
  const painted = !(img instanceof HTMLImageElement);
  const width = Math.max(1, Math.round(painted ? img.width / 4 : w));
  const height = Math.max(1, Math.round(painted ? img.height / 4 : h));
  function blur(radius: number) {
    return bakeSprite(width + padding * 2, height + padding * 2, ctx => {
      ctx.shadowColor = '#472b15';
      ctx.shadowBlur = radius;
      // Keep the source out of the mask, even along translucent edges.
      ctx.shadowOffsetX = ctx.canvas.width;
      ctx.drawImage(img, padding - ctx.canvas.width, padding, width, height);
    });
  }
  const shadow = { contact: blur(2.5), sun: blur(6), ambient: blur(15), width, height };
  cache.set(img, shadow);
  return shadow;
}

export function paintSprite(
  ctx: Pen,
  img: Sprite,
  x: number,
  y: number,
  w: number,
  h: number,
  pass: LightPass,
  depth: number,
  lifted: boolean,
  icon = false
) {
  if (icon) {
    ctx.drawImage(img, x, y, w, h);
    return;
  }
  const shadow = masks(img, w, h);
  const px = (padding * w) / shadow.width,
    py = (padding * h) / shadow.height;
  // Invert the part transform so the sun stays fixed even for a spinning
  // rotor seen edge-on. Its blades and its guard cast onto the same spot.
  const { a, b, c, d } = ctx.getTransform();
  const det = a * d - b * c;
  const sx = 0.94 * ctx.canvas.width / BOARD_WIDTH;
  const sy = ctx.canvas.height / BOARD_HEIGHT;
  const dx = (d * sx - c * sy) / det;
  const dy = (a * sy - b * sx) / det;
  const alpha = ctx.globalAlpha;
  function layer(mask: BakedSprite, offset: number, opacity: number) {
    ctx.globalAlpha = alpha * opacity;
    ctx.drawImage(mask, x - px + dx * offset, y - py + dy * offset, w + 2 * px, h + 2 * py);
  }
  if (pass !== 'surface') {
    // Sample the thickness of the part along the light ray. A sharp edge
    // at its foot opens into a broad penumbra towards the end of the cast.
    const reach = depth * 2.35;
    const lift = lifted ? 19 : 0;
    const strength = Math.min(1.28, 0.56 + 14 / Math.min(w, h)) * (lifted ? 0.73 : 1);
    layer(shadow.ambient, lift + reach * 0.86, 0.17 * strength);
    layer(shadow.ambient, lift + reach * 0.64, 0.16 * strength);
    layer(shadow.sun, lift + reach * 0.47, 0.13 * strength);
    layer(shadow.sun, lift + reach * 0.32, 0.12 * strength);
    layer(shadow.sun, lift + reach * 0.19, 0.12 * strength);
    layer(lifted ? shadow.sun : shadow.contact, lift + reach * 0.07, 0.14 * strength);
  }
  if (pass !== 'cast') {
    if (!lifted) layer(shadow.contact, Math.min(2.3, depth * 0.32), 0.23);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, x, y, w, h);
  }
  ctx.globalAlpha = alpha;
}

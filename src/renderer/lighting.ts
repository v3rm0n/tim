export type Sprite = HTMLImageElement | HTMLCanvasElement;
export type LightPass = 'cast' | 'surface' | 'both';

interface Shadow {
  contact: HTMLCanvasElement;
  sun: HTMLCanvasElement;
  ambient: HTMLCanvasElement;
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
  const painted = img instanceof HTMLCanvasElement;
  const width = Math.max(1, Math.round(painted ? img.width / 4 : w));
  const height = Math.max(1, Math.round(painted ? img.height / 4 : h));
  function blur(radius: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width + padding * 2;
    canvas.height = height + padding * 2;
    const ctx = canvas.getContext('2d')!;
    ctx.shadowColor = '#3b2216';
    ctx.shadowBlur = radius;
    // Keep the source out of the mask, even along translucent edges.
    ctx.shadowOffsetX = canvas.width;
    ctx.drawImage(img, padding - canvas.width, padding, width, height);
    return canvas;
  }
  const shadow = { contact: blur(3), sun: blur(8), ambient: blur(20), width, height };
  cache.set(img, shadow);
  return shadow;
}

export function paintSprite(
  ctx: CanvasRenderingContext2D,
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
  const transform = ctx.getTransform();
  // Project the same upper-left light into each part's local axes, even
  // when flipped or spinning. Keep the shadow under all the solid parts.
  const dx = (transform.a * 0.84 + transform.b) / Math.hypot(transform.a, transform.b);
  const dy = (transform.c * 0.84 + transform.d) / Math.hypot(transform.c, transform.d);
  const alpha = ctx.globalAlpha;
  function layer(mask: HTMLCanvasElement, offset: number, opacity: number) {
    ctx.globalAlpha = alpha * opacity;
    ctx.drawImage(mask, x - px + dx * offset, y - py + dy * offset, w + 2 * px, h + 2 * py);
  }
  if (pass !== 'surface') {
    const offset = depth * 1.72 + (lifted ? 18 : 0);
    layer(shadow.ambient, offset * 0.78, 0.21);
    layer(shadow.sun, offset, lifted ? 0.09 : 0.13);
    layer(shadow.sun, offset * 0.77, 0.13);
    layer(shadow.sun, offset * 0.52, 0.11);
    if (!lifted) layer(shadow.sun, offset * 0.28, 0.11);
  }
  if (pass !== 'cast') {
    if (!lifted) layer(shadow.contact, Math.min(3, depth * 0.32), 0.28);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, x, y, w, h);
  }
  ctx.globalAlpha = alpha;
}

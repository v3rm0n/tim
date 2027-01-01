export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type BakedSprite = ImageBitmap | HTMLCanvasElement;

// Detached canvas sources can draw blank on Android even while the board
// and image assets still render. Snapshot each sprite once before reusing it.
export function bakeSprite(width: number, height: number, draw: (ctx: Pen) => void): BakedSprite {
  const options: CanvasRenderingContext2DSettings = { willReadFrequently: true };
  if (typeof OffscreenCanvas !== 'undefined' && 'transferToImageBitmap' in OffscreenCanvas.prototype) {
    const surface = new OffscreenCanvas(width, height);
    const ctx = surface.getContext('2d', options);
    if (ctx) {
      draw(ctx);
      try {
        return surface.transferToImageBitmap();
      } catch (error) {
        // A lost context can prevent transfer even when the API is present.
        if (!(error instanceof DOMException)) throw error;
      }
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d', options)!);
  return canvas;
}

export function paint(w: number, h: number, draw: (ctx: Pen) => void) {
  return bakeSprite(w * 4, h * 4, ctx => {
    ctx.scale(4, 4);
    draw(ctx);
  });
}

export function texture(width: number, height: number,
  shade: (x: number, y: number, data: Uint8ClampedArray, index: number) => void) {
  return bakeSprite(width, height, c => {
    const pixels = c.createImageData(width, height);
    let index = 0;
    for (let j = 0; j < height; j++) {
      for (let i = 0; i < width; i++) {
        shade((i + 0.5) / width, (j + 0.5) / height, pixels.data, index);
        index += 4;
      }
    }
    c.putImageData(pixels, 0, 0);
  });
}

export function sheen(gradient: CanvasGradient, colors: string[]) {
  colors.forEach((value, i) => gradient.addColorStop(i / (colors.length - 1), value));
  return gradient;
}

type Fill = string | CanvasGradient;

export const steel = ['#524c46', '#bdbab1', '#fffdf8', '#bcbab6', '#77716c', '#47413e', '#99958b'];
export const brass = ['#83502d', '#d2ab6a', '#fff1be', '#e3bd78', '#a16e37', '#694523', '#bf985d'];

export function rect(ctx: Pen, x: number, y: number, w: number, h: number, r: number | number[], color: Fill) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export function oval(ctx: Pen, x: number, y: number, rx: number, ry: number, color: Fill) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function screw(ctx: Pen, x: number, y: number, r: number, gold = false) {
  oval(ctx, x + 0.3, y + 0.6, r + 0.35, r + 0.35, '#35231588');
  oval(ctx, x, y, r, r, sheen(ctx.createLinearGradient(x - r, y - r, x + r, y + r), gold ? brass : steel));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.74);
  rect(ctx, -r * 0.78, -r * 0.15, r * 1.56, r * 0.36, 0.3, '#423325');
  ctx.restore();
}

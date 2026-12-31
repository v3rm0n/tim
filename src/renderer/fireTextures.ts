// A wrapping field lets the gas travel down the jet continuously, including
// across the loop seam. The smaller eddies break up the cooler outer edge.
let seed = 193;
const field = Float32Array.from({ length: 32 * 32 }, () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
  return seed / 2147483648;
});

function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y);
  const a = i & 31, b = (i + 1) & 31;
  const top = (j & 31) * 32, bottom = ((j + 1) & 31) * 32;
  const u = x - i, v = y - j;
  const blend = u * u * (3 - 2 * u);
  const first = field[top + a] + (field[top + b] - field[top + a]) * blend;
  const last = field[bottom + a] + (field[bottom + b] - field[bottom + a]) * blend;
  return first + (last - first) * v * v * (3 - 2 * v);
}

function texture(width: number, height: number,
  shade: (x: number, y: number, data: Uint8ClampedArray, index: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d')!;
  const pixels = c.createImageData(width, height);
  let index = 0;
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      shade((i + 0.5) / width, (j + 0.5) / height, pixels.data, index);
      index += 4;
    }
  }
  c.putImageData(pixels, 0, 0);
  return canvas;
}

// Bake one small frame on first use and share it across all burning parts.
const jets: HTMLCanvasElement[] = [];
export function jetFrame(seconds: number) {
  const frame = Math.round(seconds * 60) % 60;
  const flow = frame * 32 / 60;
  return jets[frame] ??= texture(80, 160, (u, v, data, i) => {
    const y = v * 8 - flow;
    const x = (u - 0.5) * 2 - v * 0.32 * noise(13, y);
    const swirl = noise(x * 3, y) + 0.5 * noise(x * 7, y * 2) + 0.25 * noise(x * 15, y * 4);
    const width = 0.48 + 0.19 * Math.sin(v * Math.PI * 1.4);
    const heat = 1.12 - 1.44 * v - (x / width) ** 2 + (0.05 + v * 0.47) * swirl;
    if (heat <= 0) return;
    data[i] = 255;
    data[i + 1] = 64 + heat * 390;
    data[i + 2] = 14 + Math.max(0, heat - 0.25) * 470;
    data[i + 3] = 255 * Math.min(1, heat * 4.6) * Math.min(1, (1 - v) * 6);
  });
}

// Soft, mottled puffs with a sunlit rim and a shaded underside.
const clouds: HTMLCanvasElement[] = [];
export function smokeTexture(index: number) {
  const variant = index % 4;
  return clouds[variant] ??= texture(96, 96, (u, v, data, i) => {
    const x = u * 2 - 1, y = v * 2 - 1;
    const a = x * 3 + variant * 7, b = y * 3;
    const billow = noise(a, b) + noise(a * 2, b * 2) * 0.5 + noise(a * 5, b * 5) * 0.2;
    const edge = 1 - x * x - y * y;
    const shade = 193 + 56 * billow - 48 * (x + y);
    data[i] = shade + 9;
    data[i + 1] = shade - 2;
    data[i + 2] = shade - 16;
    data[i + 3] = 255 * Math.max(0, edge) * Math.max(0, edge - 0.22 + 0.52 * billow);
  });
}

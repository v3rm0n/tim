import { bakeSprite } from './finishes';

// A small seamless veneer tile. Both the fibre spacing and the pore sizes
// are in board units, with fine stipple at the final physical resolution.
export function veneer(width: number, height: number, scale: number, strength: number) {
  const pixels = new ImageData(Math.round(width * scale), Math.round(height * scale));
  let seed = 83301;
  function noise() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296 - 0.5;
  }
  function field(nx: number, ny: number) {
    const values = Float32Array.from({ length: nx * ny }, noise);
    return (x: number, y: number) => {
      const u = x * nx,
        v = (y + 1) * ny;
      const i = Math.floor(u),
        j = Math.floor(v);
      const a = (j % ny) * nx,
        b = ((j + 1) % ny) * nx,
        k = (i + 1) % nx;
      const top = values[a + i] + (values[a + k] - values[a + i]) * (u - i);
      const bottom = values[b + i] + (values[b + k] - values[b + i]) * (u - i);
      return top + (bottom - top) * (v - j);
    };
  }
  const bend = field(5, Math.ceil(height / 18));
  const rings = field(3, Math.ceil(height / 8));
  const bands = field(5, Math.ceil(height / 4));
  const fibres = field(9, Math.ceil(height * 1.35));
  const pores = field(Math.ceil(width / 3), Math.ceil(height * 2.3));
  let p = 0;
  for (let j = 0; j < pixels.height; j++) {
    const y = j / pixels.height;
    for (let i = 0; i < pixels.width; i++) {
      const x = i / pixels.width;
      const v = y + (bend(x, y) * 4 + Math.sin(x * 12.566 + y * 6.283) * 1.65) / height;
      // Narrow bands of latewood drift through the longer, paler fibres.
      const phase = v * Math.round(height / 4) + rings(x, v) * 1.5;
      const latewood = Math.max(0, Math.cos(phase * 2 * Math.PI)) ** 4;
      const grain = bands(x, v) * 0.9 + fibres(x, v) * 1.25 + pores(x, v) * 0.67
        + noise() * 0.52 - (latewood - 0.19) * 0.44;
      pixels.data[p++] = grain < 0 ? 87 : 255;
      pixels.data[p++] = grain < 0 ? 44 : 249;
      pixels.data[p++] = grain < 0 ? 16 : 225;
      pixels.data[p++] = Math.abs(grain) * strength * (grain < 0 ? 1 : 1.8);
    }
  }
  return bakeSprite(pixels.width, pixels.height, ctx => ctx.putImageData(pixels, 0, 0));
}

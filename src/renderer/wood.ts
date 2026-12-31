// A small seamless veneer tile. Both the fibre spacing and the pore sizes
// are in board units, with fine stipple at the final physical resolution.
export function veneer(width: number, height: number, scale: number, strength: number) {
  const tile = document.createElement('canvas');
  tile.width = Math.round(width * scale);
  tile.height = Math.round(height * scale);
  const ctx = tile.getContext('2d')!;
  const pixels = ctx.createImageData(tile.width, tile.height);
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
  const bands = field(5, Math.ceil(height / 4));
  const fibres = field(9, Math.ceil(height * 1.35));
  const pores = field(Math.ceil(width / 3), Math.ceil(height * 2.3));
  let p = 0;
  for (let j = 0; j < tile.height; j++) {
    const y = j / tile.height;
    for (let i = 0; i < tile.width; i++) {
      const x = i / tile.width;
      const v = y + (bend(x, y) * 3.5 + Math.sin(x * 12.566 + y * 6.283) * 1.5) / height;
      const grain = bands(x, v) * 0.78 + fibres(x, v) * 1.15 + pores(x, v) * 0.55 + noise() * 0.54;
      pixels.data[p++] = grain < 0 ? 87 : 255;
      pixels.data[p++] = grain < 0 ? 44 : 249;
      pixels.data[p++] = grain < 0 ? 16 : 225;
      pixels.data[p++] = Math.abs(grain) * strength * (grain < 0 ? 1 : 1.8);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return tile;
}

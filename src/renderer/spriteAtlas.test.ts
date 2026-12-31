import { afterEach, expect, it, vi } from 'vitest';
import { getSprite, isSpriteAtlasReady, preloadSprites } from './spriteAtlas';

afterEach(() => vi.unstubAllGlobals());

it('ships every sprite requested by the atlas, including secondary poses', () => {
  const files = import.meta.glob('/public/sprites/*.{webp,png}');
  const requests = new Set<string>();
  vi.stubGlobal('window', {});
  vi.stubGlobal('Image', class {
    onload!: () => void;
    set src(url: string) {
      expect(files).toHaveProperty('/public' + url);
      requests.add(url);
      this.onload();
    }
  });

  preloadSprites();
  expect(isSpriteAtlasReady()).toBe(true);
  for (const name of [
    'catStride', 'mouseTuck', 'occupied', 'bulbOn', 'jackSheet', 'bound',
    'fan', 'fanRotor', 'fanGuard', 'domino', 'basket', 'basketBack',
  ] as const) {
    expect(requests.has(`/sprites/${name}.webp`)).toBe(true);
    expect(getSprite(name)).toBeTruthy();
  }
});

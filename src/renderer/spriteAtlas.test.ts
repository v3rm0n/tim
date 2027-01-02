import { afterEach, expect, it, vi } from 'vitest';
import { ALL_LEVELS } from '../levels/campaignLevels';
import { getSprite, isSpriteAtlasReady, preloadSprites } from './spriteAtlas';

afterEach(() => vi.unstubAllGlobals());

it('ships the sprites requested by the atlas, including secondary poses', () => {
  const files = import.meta.glob('/public/sprites/**/*');
  const requests = new Set<string>();
  vi.stubGlobal('window', {});
  vi.stubGlobal('Image', class {
    onload!: () => void;
    set src(url: string) {
      requests.add(url);
      this.onload();
    }
  });

  preloadSprites();
  expect([...requests].map(url => `/public${url}`).sort()).toEqual(Object.keys(files).sort());
  expect(isSpriteAtlasReady()).toBe(true);
  for (const name of [
    'catStride', 'mouseTuck', 'occupied', 'bulbOn', 'jackSheet', 'bound',
    'fan', 'fanRotor', 'fanGuard', 'domino', 'basket', 'basketBack',
  ] as const) {
    expect(requests.has(`/sprites/${name}.webp`)).toBe(true);
    expect(getSprite(name)).toBeTruthy();
  }
});

it('ships a WebP illustration for every level with a custom campaign picture', () => {
  const files = import.meta.glob('/public/levels/**/*');
  const expected = ALL_LEVELS
    .filter(level => level.picture)
    .map(level => `/public/levels/${level.slug}.webp`)
    .sort();
  expect(Object.keys(files).sort()).toEqual(expected);
});

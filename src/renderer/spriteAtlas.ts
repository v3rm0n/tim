import { materials } from './materials';
import type { Sprite } from './lighting';

const PNG_SPRITES = [
  'rubber_ball',
  'steel_ball',
  'balloon',
  'pin',
  'chute',
  'bucket',
] as const;

const WEBP_SPRITES = [
  'mirror', 'switch', 'trapdoor', 'dowel', 'bracket', 'fastener',
  'spring', 'seesaw_fulcrum', 'seesaw_beam', 'motor_body', 'pulley', 'conveyor',
  'fan', 'fanRotor', 'fanGuard', 'domino', 'basket', 'basketBack',
  'windmill', 'gearFace', 'brassBlank', 'shear', 'jackSheet',
  'gerbil', 'asleep', 'bound', 'gather', 'eye_hook', 'mitt', 'piston',
  'bellows', 'trampoline', 'cap', 'generator', 'candle', 'braid', 'match',
  'cat', 'catStride', 'catLand', 'catTuck',
  'mouse', 'mouseStride', 'mouseLand', 'mouseTuck',
  'fishbowl', 'mouse_hole', 'occupied',
  'bulb', 'bulbOn', 'solar_panel',
  'flashlight', 'magnifier', 'rocket', 'brick_wall',
  'laser', 'sensor', 'magnet', 'bell',
  'rope', 'belt', 'wire', 'power',
] as const;
const ALL_SPRITES = [...PNG_SPRITES, ...WEBP_SPRITES];

export type SpriteName = (typeof ALL_SPRITES)[number] | keyof typeof materials;
const images = new Map<SpriteName, Sprite>();
const listeners = new Set<() => void>();
let started = false;
let loadedCount = 0;
let repaintPending = false;

export function preloadSprites(): void {
  if (started || typeof window === 'undefined') return;
  started = true;

  for (const name of ALL_SPRITES) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      images.set(name, img);
      loadedCount++;
      // Loading a batch of sprites only needs one repaint of the level tiles.
      if (repaintPending || !listeners.size) return;
      repaintPending = true;
      requestAnimationFrame(() => {
        repaintPending = false;
        for (const cb of listeners) cb();
      });
    };
    const format = WEBP_SPRITES.some(s => s === name) ? 'webp' : 'png';
    img.src = `${import.meta.env.BASE_URL}sprites/${name}.${format}`;
  }
}

export function getSprite(name: SpriteName): Sprite | null {
  if (typeof window === 'undefined') return null;
  if (!started) preloadSprites();
  const cached = images.get(name);
  if (cached) return cached;
  if (!(name in materials)) return null;
  const sprite = materials[name as keyof typeof materials]();
  images.set(name, sprite);
  return sprite;
}

export function isSpriteAtlasReady(): boolean {
  return loadedCount >= ALL_SPRITES.length;
}

export function subscribeSpriteLoad(cb: () => void): () => void {
  if (!started && typeof window !== 'undefined') {
    preloadSprites();
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

import { FOCAL_LENGTH } from '../engine/laser';
import { type BakedSprite, Pen, texture } from './finishes';

// Each column covers four board units along the ray. Across the ray we
// need more samples to resolve the reflector's fine bands of light.
const BEAM_RANGE = 2048;
const BEAM_RADIUS = 76;
const lamps: Partial<Record<'flashlight' | 'bulb', BakedSprite>> = {};

function band(d: number) {
  return Math.exp(-d * d);
}

export function lampTexture(source: 'flashlight' | 'bulb') {
  const bulb = source === 'bulb';
  return lamps[source] ??= texture(BEAM_RANGE / 4, BEAM_RADIUS * 4, (u, v, data, i) => {
    const x = u * BEAM_RANGE;
    const spread = x / (x + (bulb ? 165 : 305));
    const radius = bulb ? 17 + 35 * spread : 11 + 34 * spread;
    const y = (v * 2 - 1) * BEAM_RADIUS / radius;
    const r = Math.abs(y);
    if (r > 1.85) return;

    // A broad incandescent wash, or a more directional reflector with
    // a pale centre and a second, softer ring in the spill.
    const core = band(y * (bulb ? 1.95 : 1.78));
    const spill = band(y * 1.22);
    const ring = bulb ? 0 : band((r - 0.83) * 6);
    const rays = 0.046 * Math.sin(19 * y + 1) + 0.033 * Math.sin(39 * y)
      + 0.038 * Math.cos(57 * y + 0.014 * x);
    const light = (core * 0.52 + spill * 0.57 + ring * 0.14) * (1 + rays * 0.55);
    const white = Math.min(1, core * (1.13 - 0.47 * spread) + rays * (bulb ? 0.5 : 1));
    data[i] = 255;
    data[i + 1] = (bulb ? 161 : 193) + white * (bulb ? 98 : 76);
    data[i + 2] = (bulb ? 25 : 61) + white * (bulb ? 179 : 188);
    data[i + 3] = 255 * light * (1 - 0.57 * spread);
  });
}

// Feather a short distance at each fitting, so the spill doesn't end in a
// square corner at a mirror or a small target. Reuse one low-res strip.
let strip: Pen | undefined;
export function drawLamp(c: Pen, source: 'flashlight' | 'bulb', length: number, distance: number) {
  const image = lampTexture(source);
  if (!strip) {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = image.height;
    strip = canvas.getContext('2d')!;
  }
  const inset = distance ? 0 : 6;
  const span = length + inset;
  const start = Math.min(distance, BEAM_RANGE - span);
  const { width, height } = strip.canvas;
  strip.globalCompositeOperation = 'copy';
  strip.drawImage(image, start / 4, 0, span / 4, image.height, 0, 0, width, height);
  const fade = strip.createLinearGradient(0, 0, width, 0);
  const edge = Math.min(0.5, 37 / span);
  fade.addColorStop(0, distance ? '#0000' : '#000');
  fade.addColorStop(edge, '#000');
  fade.addColorStop(1 - edge, '#000');
  fade.addColorStop(1, '#0000');
  strip.globalCompositeOperation = 'destination-in';
  strip.fillStyle = fade;
  strip.fillRect(0, 0, width, height);
  c.drawImage(strip.canvas, -inset, -BEAM_RADIUS, span, 2 * BEAM_RADIUS);
}

const cones: BakedSprite[] = [];
export const CONE_RADIUS = 32;

export function focusTexture(laser: boolean) {
  // The glass gathers a fan of rays. Contract both the core and its
  // penumbra towards the heat point, keeping the incident laser red.
  return cones[Number(laser)] ??= texture(FOCAL_LENGTH * 3, CONE_RADIUS * 6, (u, v, data, i) => {
    const width = 24 * (1 - u) + 0.75;
    const y = (v * 2 - 1) * CONE_RADIUS / width;
    const r = Math.abs(y);
    if (r > 1.4) return;
    const rim = band((r - 0.76) * 7);
    const rays = 0.064 * Math.sin(18 * y) + 0.047 * Math.cos(33 * y);
    const core = band(y * 1.3);
    const light = (0.36 + 0.73 * core + rays + 0.11 * rim) * band(Math.max(0, r - 0.6) * 3.2);
    const white = Math.min(1, 0.21 + core * 0.62 + rays + u * u * 0.43 - rim * 0.1);
    data[i] = 255;
    data[i + 1] = laser ? 57 + 178 * white : 167 + 102 * white;
    data[i + 2] = (laser ? 30 : 10) + 218 * white;
    data[i + 3] = 255 * light * (0.84 + 0.52 * u) * Math.min(1, u * 7);
  });
}

import { afterEach, expect, it, vi } from 'vitest';
import { FOCAL_LENGTH } from '../engine/laser';
import { drawLightShafts } from './beams';
import { focusTexture, lampTexture } from './beamTextures';

afterEach(() => vi.unstubAllGlobals());

function captureTextures() {
  const pixels = new Map<object, Uint8ClampedArray>();
  vi.stubGlobal('document', {
    createElement() {
      const canvas = {
        getContext: () => ({
          createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData: (image: ImageData) => pixels.set(canvas, image.data),
        }),
      };
      return canvas;
    },
  });
  return (canvas: ReturnType<typeof lampTexture>, u: number, v: number) => {
    const index = (Math.floor(v * canvas.height) * canvas.width + Math.floor(u * canvas.width)) * 4;
    const data = pixels.get(canvas)!;
    return { blue: data[index + 2], alpha: data[index + 3] };
  };
}

it('gives the bulb a wider, warmer spill and fades both beams with distance', () => {
  const sample = captureTextures();
  const lamp = lampTexture('flashlight'), bulb = lampTexture('bulb');
  expect(sample(bulb, 0.1, 0.7).alpha).toBeGreaterThan(sample(lamp, 0.1, 0.7).alpha);
  expect(sample(bulb, 0.1, 0.5).blue).toBeLessThan(sample(lamp, 0.1, 0.5).blue);
  for (const image of [lamp, bulb]) {
    expect(sample(image, 0.02, 0.5).alpha).toBeGreaterThan(sample(image, 0.5, 0.5).alpha);
    expect(sample(image, 0.1, 0).alpha).toBe(0);
  }
  expect(lampTexture('flashlight')).toBe(lamp);
});

it('concentrates light toward the axis and crops a blocked cone without moving the focus', () => {
  const sample = captureTextures();
  const cone = focusTexture(false);
  expect(sample(cone, 0.25, 0.7).alpha).toBeGreaterThan(0);
  expect(sample(cone, 0.9, 0.7).alpha).toBe(0);
  expect(sample(cone, 0.9, 0.5).alpha).toBeGreaterThan(240);

  const transform = vi.fn(), drawImage = vi.fn();
  const c = { save() {}, restore() {}, translate() {}, rotate() {}, transform, drawImage };
  drawLightShafts(c as unknown as CanvasRenderingContext2D, [{
    source: 'bulb', startsBeam: false, hitReflect: false, hitSensor: false,
    x1: 100, y1: 200, x2: 100 + FOCAL_LENGTH / 2, y2: 200, lens: { x: 100, y: 220 },
  }], 0);
  expect(transform).toHaveBeenCalledWith(1, -20 / FOCAL_LENGTH, 0, 1, 0, 20);
  expect(drawImage.mock.calls[0][3]).toBe(cone.width / 2);
});

import { afterEach, expect, it, vi } from 'vitest';
import { jetFrame, smokeTexture } from './fireTextures';

afterEach(() => vi.unstubAllGlobals());

it('keeps the nozzle hot through a whole loop and reuses the same frames on replay', () => {
  // Capture the generated RGBA data without a browser or canvas dependency.
  const pixels = new Map<object, ImageData>();
  vi.stubGlobal('document', {
    createElement() {
      return {
        getContext() {
          return {
            createImageData: (width: number, height: number) => ({
              width, height, data: new Uint8ClampedArray(width * height * 4),
            }),
            putImageData: (image: ImageData) => pixels.set(this, image),
          };
        },
      };
    },
  });
  const frames = Array.from({ length: 60 }, (_, i) => jetFrame(i / 60));
  for (const [i, frame] of frames.entries()) {
    expect(jetFrame(1 + i / 60)).toBe(frame);
    const { data, width } = pixels.get(frame)!;
    const center = Math.floor(width / 2) * 4;
    expect(data[center + 3]).toBe(255);
    expect(data[3]).toBe(0);
    expect(data[data.length - width * 4 + center + 3]).toBeLessThan(10);
  }
  expect(pixels.get(frames[0])!.data).not.toEqual(pixels.get(frames[15])!.data);
  expect(smokeTexture(12)).toBe(smokeTexture(0));
});

import { veneer } from './wood';
import { type BakedSprite, paint, sheen } from './finishes';

let birchGrain: BakedSprite | undefined;
const planks = new Map<number, BakedSprite>();

// Cache actual lengths so the grain, end caps and shadow blur keep their scale.
export function plankSprite(length: number) {
  const width = Math.max(4, Math.min(1500, Math.round(length)));
  const cached = planks.get(width);
  if (cached) return cached;
  const sprite = timber(width);
  if (planks.size >= 24) planks.delete(planks.keys().next().value!);
  planks.set(width, sprite);
  return sprite;
}

function timber(width = 220) {
  return paint(width, 18, (ctx) => {
    ctx.beginPath();
    ctx.roundRect(0, 0, width, 18, 1.3);
    ctx.clip();
    ctx.fillStyle = sheen(ctx.createLinearGradient(0, 0, 0, 18), [
      '#f9e3be',
      '#e9cba4',
      '#e4c29a',
      '#d2aa84',
    ]);
    ctx.fillRect(0, 0, width, 18);
    birchGrain ??= veneer(320, 18, 4, 50);
    for (let x = 0; x < width; x += 320) {
      ctx.drawImage(birchGrain, x, 0, 320, 18);
    }
    ctx.fillStyle = sheen(ctx.createLinearGradient(0, 0, width, 0), [
      '#ffe9c340',
      '#fff3e14d',
      '#9c6a3f26',
    ]);
    ctx.fillRect(0, 0, width, 18);
    ctx.fillStyle = '#fff6dcaf';
    ctx.fillRect(0, 0, width, 1.2);
    ctx.fillRect(0, 0, 1.1, 17);
    ctx.fillStyle = '#915c3333';
    ctx.fillRect(0, 14.4, width, 3.6);
    ctx.fillStyle = '#6732185c';
    ctx.fillRect(0, 17, width, 1);
    ctx.fillRect(width - 3, 0, 3, 18);
    ctx.fillStyle = '#ffeac363';
    ctx.fillRect(1, 13.8, width - 4, 0.65);
  });
}

export const materials = { plank: timber };

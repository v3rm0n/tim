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
    ctx.fillStyle = sheen(ctx.createLinearGradient(0, 0, 0, 18),
      ['#f2d8b8', '#e3c29d', '#ddba95', '#d2a880']);
    ctx.fillRect(0, 0, width, 18);
    birchGrain ??= veneer(320, 18, 4, 58);
    for (let x = 0; x < width; x += 320) {
      ctx.drawImage(birchGrain, x, 0, 320, 18);
    }
    ctx.fillStyle = sheen(ctx.createLinearGradient(0, 0, width, 0), [
      '#fff2da23',
      '#fff3e126',
      '#a5623c19',
    ]);
    ctx.fillRect(0, 0, width, 18);
    // Narrow, planed bevels leave the bearing surfaces on the collider.
    ctx.fillStyle = '#fff4da99';
    ctx.fillRect(0, 0, width, 1.1);
    ctx.fillRect(0, 1, 1, 15);
    ctx.fillStyle = sheen(ctx.createLinearGradient(0, 14, 0, 18),
      ['#ffeac35e', '#93562b39', '#713c2452', '#4a200b87']);
    ctx.fillRect(0, 14, width, 4);
    ctx.fillStyle = sheen(ctx.createLinearGradient(width - 4, 0, width, 0),
      ['#ffe7c672', '#9c63444c', '#5b301f72']);
    ctx.fillRect(width - 4, 0, 4, 18);
  });
}

export const materials = { plank: timber };

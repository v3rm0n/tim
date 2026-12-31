import { veneer } from './wood';
import { paint, sheen } from './finishes';
import { fanBody, fanGuard, fanRotor } from './fan';
import { devices } from './devices';
import { animalMaterials } from './animalMaterials';
import { clockworkMaterials } from './clockworkMaterials';
import { sparksMaterials } from './sparkMaterials';

let birchGrain: HTMLCanvasElement | undefined;
const planks = new Map<number, HTMLCanvasElement>();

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

// Draw the two walls independently so a captured ball passes behind the
// front wires, but can occlude the back of the basket and its hardware.
function mesh(front: boolean) {
  return paint(104, 76, (ctx) => {
    ctx.translate(52, 6);
    ctx.lineCap = 'round';
    const brass = sheen(ctx.createLinearGradient(-51, 0, 51, 8), [
      '#81522f',
      '#dcba7b',
      '#f4ddaa',
      '#a87742',
      '#e6c58e',
      '#ba9056',
      '#80562e',
    ]);
    function wire(width: number) {
      ctx.strokeStyle = front ? '#694420' : '#846546';
      ctx.lineWidth = width;
      ctx.stroke();

      ctx.strokeStyle = brass;
      ctx.lineWidth = width * 0.64;
      ctx.stroke();
    }
    function band(t: number, width: number) {
      const r = 49 - t * 13;
      ctx.beginPath();
      ctx.ellipse(0, 64 * t, r, 4.2, 0, 0, Math.PI, !front);
      wire(width);
    }
    ctx.globalAlpha = front ? 1 : 0.48;
    for (let i = 0; i <= 14; i++) {
      const a = ((i + (front ? 0 : 0.45)) * Math.PI) / 14;
      const y = Math.sin(a) * (front ? 4.2 : -4.2);
      ctx.beginPath();
      ctx.moveTo(49 * Math.cos(a), y);
      ctx.lineTo(36 * Math.cos(a), 64 + y);
      wire(front ? 2.2 : 1.45);
    }
    for (let i = 1; i < 7; i++) band(i / 7, front ? 2.15 : 1.4);
    band(1, 3.2);
    band(0, 4.9);
  });
}

function bell() {
  return paint(58, 58, (ctx) => {
    const steel = ['#322d28', '#97928b', '#e2d9c9', '#776c61', '#342f29'];
    const gold = ['#fff8dd', '#f8dea0', '#d3ac69', '#a3783e', '#72481f', '#d6ae6e'];
    const dome = (x: number, y: number, r: number, colors: string[]) => {
      ctx.fillStyle = sheen(
        ctx.createRadialGradient(x - r * 0.42, y - r * 0.46, 0, x, y, r),
        colors
      );
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = sheen(ctx.createLinearGradient(36, 29, 53, 52), steel);
    ctx.beginPath();
    ctx.moveTo(26, 41);
    ctx.lineTo(26, 53);
    ctx.quadraticCurveTo(53, 53, 53, 29);
    ctx.stroke();
    ctx.fillStyle = sheen(ctx.createLinearGradient(16, 0, 36, 0), steel);
    ctx.beginPath();
    ctx.roundRect(16, 47, 20, 10, 4);
    ctx.fill();
    dome(53, 28, 4.4, steel);
    dome(26, 26, 25, steel);
    dome(25.5, 25, 24.5, gold);
    dome(25.5, 25, 22.4, [
      '#fffef2',
      '#f8e3b4',
      '#d4b377',
      '#c29a5f',
      '#99713d',
      '#734d26',
      '#b58c53',
    ]);
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = 0.46;
    ctx.drawImage(veneer(50, 50, 4, 26), 0, 0, 50, 50);
    ctx.restore();
    dome(26.5, 26.5, 5, ['#6d512e', '#866335', '#f6d69c']);
    dome(25.5, 25, 4.4, gold);
  });
}

function domino() {
  return paint(20, 64, (ctx) => {
    ctx.beginPath();
    ctx.roundRect(0, 0, 20, 64, 2);
    ctx.clip();
    ctx.fillStyle = sheen(ctx.createLinearGradient(0, 0, 21, 5), [
      '#f5e8cb',
      '#fffae9',
      '#f6ecd7',
      '#e4d3b4',
    ]);
    ctx.fillRect(0, 0, 20, 64);
    ctx.fillStyle = sheen(ctx.createLinearGradient(13, 0, 20, 0), [
      '#cfb596',
      '#bc9d76',
      '#a18362',
    ]);
    ctx.fillRect(13, 0, 7, 64);
    ctx.save();
    ctx.translate(20, 0);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(veneer(64, 20, 4, 28), 0, 0, 64, 20);
    ctx.restore();
    ctx.fillStyle = '#724822ac';
    ctx.fillRect(0, 31, 13, 1.3);
    ctx.fillRect(0, 62, 20, 2);
    ctx.fillStyle = '#fff9e5';
    ctx.fillRect(12, 0, 1, 62);
    for (const y of [8, 22, 40, 54])
      for (const x of [3.7, 9.3]) {
        ctx.beginPath();
        ctx.ellipse(x, y, 1.55, 2.4, 0, 0, Math.PI * 2);
        ctx.fillStyle = sheen(ctx.createLinearGradient(x, y - 2, x, y + 2), [
          '#291e16',
          '#584438',
          '#af936f',
        ]);
        ctx.fill();
      }
  });
}

export const materials = {
  ...devices,
  ...sparksMaterials,
  ...animalMaterials,
  ...clockworkMaterials,
  fan: fanBody,
  fanGuard,
  fanRotor,
  plank: timber,
  bell,
  domino,
  basket: () => mesh(true),
  basketBack: () => mesh(false),
};

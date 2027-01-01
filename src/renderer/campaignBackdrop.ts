import { BOARD_HEIGHT, BOARD_WIDTH } from '../types/game';
import { getPegboardBackdrop } from './boardBackdrop';
import { titleGrid } from './pegGrid';
import { type BakedSprite, oval, paint, sheen } from './finishes';
import { paintSprite } from './lighting';
import { pulleySprite } from './machinery';
import { plankSprite } from './materials';
import { bracketFrame } from './mounts';
import { drawTwine } from './rope';
import { getSprite } from './spriteAtlas';

let weight: BakedSprite | undefined;

function brassWeight() {
  const stock = getSprite('brassBlank');
  if (!stock) return;
  return weight ??= paint(22, 22, c => {
    c.drawImage(stock, 0, 0, 22, 22);
    const glow = c.createRadialGradient(7, 6, 0, 11, 11, 10.7);
    oval(c, 11, 11, 10.7, 10.7, sheen(glow,
      ['#fffefa', '#ffe8acbb', '#dbb77888', '#6237098f', '#ecd8aa55']));
    oval(c, 7.6, 6.4, 1.65, 1.9, '#fffbed');
  });
}

export function paintCampaignBackdrop(canvas: HTMLCanvasElement) {
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!width || !height) return;
  const compact = getComputedStyle(canvas).getPropertyValue('--compact-menu').trim() === '1';
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d')!;
  const board = getPegboardBackdrop(canvas.width, canvas.height, { width, height, compact });
  ctx.drawImage(board, 0, 0, canvas.width, canvas.height);
  if (compact) return;

  ctx.scale(canvas.width / BOARD_WIDTH, canvas.height / BOARD_HEIGHT);
  ctx.imageSmoothingQuality = 'high';
  const shelf = plankSprite(180);
  const ball = getSprite('rubber_ball');
  const bracket = bracketFrame(24);
  paintSprite(ctx, shelf, 60, 606, 180, 18, 'cast', 26, false);
  if (ball) paintSprite(ctx, ball, 114, 553, 54, 54, 'cast', 22, false);
  if (bracket) {
    for (const x of [titleGrid.holeX[2], titleGrid.holeX[6]]) {
      paintSprite(ctx, bracket, x - 9, titleGrid.holeY[23] - 24, 18, 31, 'both', 5, false);
    }
  }
  paintSprite(ctx, shelf, 60, 606, 180, 18, 'surface', 26, false);
  if (ball) paintSprite(ctx, ball, 114, 553, 54, 54, 'surface', 22, false);

  // The ropes meet the groove on either side of the wheel.
  const pulley = pulleySprite();
  const bob = brassWeight();
  for (const [x, y] of [[1148, 334], [1204, 418]]) {
    drawTwine(ctx, [{ x, y: 184 }, { x, y }]);
    if (bob) paintSprite(ctx, bob, x - 11, y - 11, 22, 22, 'both', 18, false);
  }
  if (pulley) paintSprite(ctx, pulley, 1145, 153, 62, 62, 'both', 21, false);
}

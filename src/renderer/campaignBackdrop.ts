import { BOARD_HEIGHT, BOARD_WIDTH } from '../types/game';
import { getPegboardBackdrop } from './boardBackdrop';
import { paintSprite } from './lighting';
import { drawPart } from './partRenderer';
import { drawTwine } from './rope';
import { getSprite } from './spriteAtlas';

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
  drawPart(ctx, {
    id: 'shelf', type: 'plank', x: 150, y: 615, angle: 0,
    flipped: false, locked: true, props: { width: 180 },
  });
  const ball = getSprite('rubber_ball');
  if (ball) paintSprite(ctx, ball, 114, 552, 54, 54, 'both', 24, false);

  // The ropes meet the groove on either side of the wheel.
  const pulley = getSprite('pulley');
  const bob = getSprite('fastener');
  for (const [x, y] of [[1148, 334], [1202, 420]]) {
    drawTwine(ctx, [{ x, y: 184 }, { x, y }]);
    if (bob) paintSprite(ctx, bob, x - 11, y - 11, 22, 22, 'both', 18, false);
  }
  if (pulley) paintSprite(ctx, pulley, 1144, 153, 62, 62, 'both', 25, false);
}

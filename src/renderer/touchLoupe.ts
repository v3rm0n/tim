import { BOARD_HEIGHT, BOARD_WIDTH, Point } from '../types/game';
import { interfaceColors } from '../interfaceColors';

// Sample the finished frame so the lens also shows sockets, beams and collisions.
// The context uses board coordinates, but drawImage reads physical canvas pixels.
export function drawTouchLoupe(ctx: CanvasRenderingContext2D, cssWidth: number, finger: Point, blocked: boolean, guides?: Point) {
  const unit = BOARD_WIDTH / cssWidth;
  const width = Math.min(190 * unit, BOARD_WIDTH * 0.36);
  const height = width * 0.65;
  // Keep the magnifier clear of both alignment lines.
  const x = (guides ?? finger).x < BOARD_WIDTH / 2 ? BOARD_WIDTH - width - 8 * unit : 8 * unit;
  const y = guides && guides.y < height + 12 * unit ? BOARD_HEIGHT - height - 8 * unit : 8 * unit;
  const magnification = 1.65;
  const cropW = width / magnification;
  const cropH = height / magnification;
  const sx = Math.max(0, Math.min(BOARD_WIDTH - cropW, finger.x - cropW / 2));
  const sy = Math.max(0, Math.min(BOARD_HEIGHT - cropH, finger.y - cropH / 2));
  const scaleX = ctx.canvas.width / BOARD_WIDTH;
  const scaleY = ctx.canvas.height / BOARD_HEIGHT;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 12 * unit);
  ctx.clip();
  ctx.drawImage(ctx.canvas, sx * scaleX, sy * scaleY, cropW * scaleX, cropH * scaleY, x, y, width, height);
  ctx.strokeStyle = '#fffaf0';
  ctx.lineWidth = 9 * unit;
  ctx.stroke();
  ctx.strokeStyle = blocked ? interfaceColors.danger : interfaceColors.tealDark;
  ctx.lineWidth = 5 * unit;
  ctx.stroke();
  ctx.restore();
}

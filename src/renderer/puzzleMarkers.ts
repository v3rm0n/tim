import { BOARD_HEIGHT, BOARD_WIDTH, type PartInstance } from '../types/game';
import { getPartDimensions } from '../engine/partCatalog';
import { interfaceColors } from '../interfaceColors';

export function drawPuzzleMarker(ctx: CanvasRenderingContext2D, part: PartInstance, mark: string, focus = false) {
  const { width, height } = getPartDimensions(part.type, part.props);
  const color = mark === '+' ? interfaceColors.tealDark : mark ? '#a64c2e' : '#725632';
  ctx.save();
  ctx.translate(part.x, part.y);
  ctx.rotate(part.angle);
  ctx.beginPath();
  ctx.roundRect(-width / 2 - 7, -height / 2 - 7, width + 14, height + 14, 12);
  ctx.strokeStyle = '#fff9ed';
  ctx.lineWidth = focus ? 10 : 7;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = focus ? 6 : 4;
  ctx.stroke();
  if (focus) {
    ctx.fillStyle = color + '2a';
    ctx.fill();
  }
  ctx.restore();
  if (!mark) return;
  const x = Math.min(BOARD_WIDTH - 24, part.x + 24);
  const y = Math.max(24, Math.min(BOARD_HEIGHT - 24, part.y - height / 2 - 10));
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 19, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#fff9ed';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(mark, x, y + 1);
  ctx.restore();
}

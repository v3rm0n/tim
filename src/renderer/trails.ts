import { BOARD_HEIGHT, BOARD_WIDTH, FRAME_THICKNESS, type Point } from '../types/game';
import type { WorkshopBackdrop } from './boardBackdrop';

export const trailStyle = {
  steel: 'rgba(71, 85, 105, 0.55)',
  width: 2.6,
  dash: [6, 8],
  cap: 'round' as const,
};

// The wood can extend beyond the canvas on all four sides. Locate the snapped
// part on the zoomed/panned canvas, but end each guide at the fixed oak frame.
export function positionGuides(path: SVGPathElement, center: Point, canvas: DOMRect, background?: WorkshopBackdrop) {
  const origin = path.ownerSVGElement!.getBoundingClientRect();
  // Compact layouts draw the wood directly on the playfield canvas.
  const board = background ? origin : canvas;
  const scale = canvas.width / BOARD_WIDTH;
  const rail = background?.railPx ?? FRAME_THICKNESS * scale;
  const left = board.left - origin.left + rail;
  const top = board.top - origin.top + rail;
  const right = board.right - origin.left - rail;
  const bottom = board.bottom - origin.top - (background?.bottomPx ?? rail);
  const x = canvas.left - origin.left + center.x * scale;
  const y = canvas.top - origin.top + center.y * canvas.height / BOARD_HEIGHT;

  // Keep the dash proportions readable even on the smallest phone boards.
  const unit = Math.max(0.75, scale);
  path.setAttribute('stroke-width', String(trailStyle.width * unit));
  path.setAttribute('stroke-dasharray', trailStyle.dash.map(n => n * unit).join(' '));
  path.setAttribute('d', `M${left} ${y}H${right} M${x} ${top}V${bottom}`);
}

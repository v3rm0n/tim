import { BOARD_HEIGHT, BOARD_WIDTH, BoardEdge, FRAME_THICKNESS, LaserSegment, RuntimePartState } from '../types/game';
import { oval, Pen, rect, screw, sheen } from './finishes';
import { light } from './power';
import { getSprite } from './spriteAtlas';

export function drawExit(c: Pen, target: RuntimePartState, edge: BoardEdge) {
  const angle = { top: 0, right: 0.5, bottom: 1, left: -0.5 }[edge] * Math.PI;
  const vertical = edge === 'top' || edge === 'bottom';
  const size = vertical ? BOARD_HEIGHT : BOARD_WIDTH;
  const inset = FRAME_THICKNESS / 2;
  const cross = edge === 'top' || edge === 'left' ? inset : size - inset;
  c.save();
  c.translate(vertical ? target.x : cross, vertical ? cross : target.y);
  c.rotate(angle);
  rect(c, -46, -9, 92, 20, 6, '#705439');
  rect(c, -46, -10, 92, 19, 6, sheen(c.createLinearGradient(0, -10, 0, 9), ['#668e89', '#305c5d']));
  for (const x of [-37, 37]) screw(c, x, 0, 3.5, true);
  c.strokeStyle = '#fff3cb';
  c.lineWidth = 3;
  c.lineCap = c.lineJoin = 'round';
  for (const x of [-18, 0, 18]) {
    c.beginPath();
    c.moveTo(x - 5, 2);
    c.lineTo(x, -4);
    c.lineTo(x + 5, 2);
    c.stroke();
  }
  c.restore();
}

export function drawExhaust(c: Pen, t: number) {
  const size = 34 + 6 * Math.sin(t * 61);
  c.save();
  c.translate(0, 39);
  for (let i = 0; i < 10; i++) {
    const phase = (i / 10 + t * 2.2) % 1;
    const distance = Math.min(t * 480, 108);
    c.globalAlpha = 0.24 * (1 - phase);
    oval(c, Math.sin(i * 16) * phase * 14, 8 + phase * distance, 5 + phase * 12, 10 + phase * 10, i % 2 ? '#726357' : '#fff8df');
  }
  c.globalAlpha = 1;
  c.fillStyle = sheen(c.createLinearGradient(0, 0, 0, size), ['#fffbe6', '#ffd245', '#ff722d', '#dd502a00']);
  c.beginPath();
  c.moveTo(-6, 0);
  c.quadraticCurveTo(-10, 11, 0, size);
  c.quadraticCurveTo(10, 11, 6, 0);
  c.fill();
  light(c, 0, 9, true, t);
  c.restore();
}

export function drawBurst(c: Pen, p: RuntimePartState) {
  const t = p.burstAge ?? 1;
  if (t > 0.7) return;
  const wall = p.broken ? getSprite('brick_wall') : null;
  c.save();
  c.translate(p.x, p.y);
  const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
  for (let i = 0; i < 17; i++) {
    const along = ((i * 43) % 110 - 55) * (p.broken ? 1 : 0.3);
    const x = cos * along + Math.sin(i * 2.4) * 112 * t;
    const y = sin * along + Math.cos(i * 2.4) * 84 * t;
    c.globalAlpha = 0.35 * (1 - t / 0.7);
    oval(c, x, y - 32 * t, 6 + t * 23, 8 + t * 17, i % 2 ? '#8e7c68' : '#fff4da');
    if (!wall) continue;
    c.save();
    c.globalAlpha = 1 - t / 0.7;
    c.translate(x, y + 285 * t * t);
    c.rotate(i + (i % 2 ? 10 : -10) * t);
    // Sample all three courses of the wall, keeping the clay grain at scale.
    const w = 11 + i % 7, h = 6 + i % 4;
    rect(c, -w / 2, -h / 2, w, h + 2, 1, '#803c24');
    c.drawImage(wall, (i * 73) % (wall.width - w * 4), 6 + (i % 3) * 54,
      w * 4, h * 4, -w / 2, -h / 2, w, h);
    c.restore();
  }
  c.restore();
}

export function drawLightBeam(c: Pen, segment: LaserSegment) {
  const { x1, x2, y1, y2, preview, focusing, focused } = segment;
  const length = Math.hypot(x2 - x1, y2 - y1);
  c.save();
  c.translate(x1, y1);
  c.rotate(Math.atan2(y2 - y1, x2 - x1));
  const width = focusing ? 18 : 10;
  const end = focusing ? (focused ? 1 : 7) : 14;
  c.fillStyle = sheen(c.createLinearGradient(0, -width, 0, width),
    ['#ffda5d22', '#ffe780a8', '#fffadbe0', '#ffe780a8', '#ffda5d22']);
  if (preview) c.globalAlpha = 0.43;
  c.beginPath();
  c.moveTo(0, -width);
  c.lineTo(length, -end);
  c.lineTo(length, end);
  c.lineTo(0, width);
  c.fill();
  c.globalAlpha = 1;
  if (preview) c.setLineDash([6, 6]);
  c.strokeStyle = preview ? '#965720ba' : '#fffce1';
  c.lineWidth = preview ? 1.8 : 2.5;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(length, 0);
  c.stroke();
  if (focused) {
    c.setLineDash([]);
    c.lineWidth = 2.5;
    c.strokeStyle = '#c76229';
    c.beginPath();
    c.arc(length, 0, 9, 0, Math.PI * 2);
    c.stroke();
    if (preview) oval(c, length, 0, 3.5, 3.5, '#ce5621');
    else light(c, length, 0, true, 0);
  }
  c.restore();
}

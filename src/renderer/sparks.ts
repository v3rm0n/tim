import { BOARD_HEIGHT, BOARD_WIDTH, BoardEdge, FRAME_THICKNESS, LaserSegment, RuntimePartState } from '../types/game';
import { oval, Pen, rect, screw, sheen } from './finishes';
import { drawExhaust, glow, smoke } from './fire';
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

export function drawBurst(c: Pen, p: RuntimePartState) {
  const t = p.burstAge ?? 1;
  if (t > 0.7) return;
  if (p.type === 'rocket') {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.angle);
    drawExhaust(c, p);
    c.restore();
  }
  // An exit leaves a fading exhaust trail with no impact cloud.
  if (p.exited) return;
  const wall = p.broken ? getSprite('brick_wall') : null;
  c.save();
  c.translate(p.x, p.y);
  const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
  for (let i = 0; i < 17; i++) {
    const along = ((i * 43) % 110 - 55) * (p.broken ? 1 : 0.3);
    const x = cos * along + Math.sin(i * 2.4) * 112 * t;
    const y = sin * along + Math.cos(i * 2.4) * 84 * t;
    smoke(c, i, x, y - 42 * t, 13 + t * 43, 0.72 * (1 - t / 0.7));
    if (!wall) continue;
    c.save();
    c.globalAlpha = 1 - t / 0.7;
    c.translate(x, y + 285 * t * t);
    c.rotate(i + (i % 2 ? 10 : -10) * t);
    // Sample all three courses of the wall, keeping the clay grain at scale.
    const w = 11 + i % 7, h = 6 + i % 4;
    // Chipped faces and a darker fracture edge show as the bricks tumble.
    c.beginPath();
    c.moveTo(-w * 0.5, -h * 0.28);
    c.lineTo(-w * 0.29, -h * 0.5);
    c.lineTo(w * 0.5, -h * 0.5);
    c.lineTo(w * 0.37, h * 0.15);
    c.lineTo(w * 0.42, h * 0.36);
    c.lineTo(w * 0.21, h * 0.5);
    c.lineTo(-w * 0.44, h * 0.5);
    c.closePath();
    c.fillStyle = '#803c24';
    c.fill();
    c.clip();
    c.drawImage(wall, (i * 73) % (wall.width - w * 4), 6 + (i % 3) * 54,
      w * 4, h * 4, -w / 2, -h / 2 - 1.5, w, h);
    c.restore();
  }
  c.restore();
}

export function drawBalloonBurst(c: Pen, p: RuntimePartState) {
  const t = p.burstAge ?? 1;
  if (t >= 0.75) return;
  // The skin snaps out from the balloon's rim, then folds and falls.
  const travel = (1 - Math.exp(-4 * t)) / 4;
  for (let i = 0; i < 12; i++) {
    const angle = i * 2.4 + p.x * 0.1;
    const distance = 16 + (235 + 100 * Math.cos(i * 7.8)) * travel;
    const turn = angle + (i % 2 ? 15 : -12) * t;
    const size = 4 + i % 4;
    c.save();
    c.translate(p.x + Math.cos(angle) * distance, p.y + Math.sin(angle) * distance - 48 * travel + 195 * t * t);
    c.rotate(turn);
    c.scale(size, size * (0.25 + 0.75 * Math.abs(Math.cos(turn * 1.6))));
    c.globalAlpha = Math.min(1, (0.75 - t) * 3);
    c.beginPath();
    c.moveTo(-1, -0.5);
    c.quadraticCurveTo(-0.3, 0.1, 0.9, -0.8);
    c.lineTo(0.7, 0.2);
    c.quadraticCurveTo(0.1, 1.2, -0.8, 0.65);
    c.closePath();
    c.fillStyle = sheen(c.createLinearGradient(-1, -0.4, 1, 0.5),
      ['#b8422f', '#fa927a', '#ffbf9d', '#ed7358', '#bc432b']);
    c.fill();
    c.restore();
  }
}

export function drawLightBeam(c: Pen, segment: LaserSegment, time: number) {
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
  if (focused && preview) {
    c.setLineDash([]);
    c.lineWidth = 2.5;
    c.strokeStyle = '#c76229';
    c.beginPath();
    c.arc(length, 0, 9, 0, Math.PI * 2);
    c.stroke();
    oval(c, length, 0, 3.5, 3.5, '#ce5621');
  } else if (focused) {
    glow(c, length, 0, 23 + Math.sin(time * 17) * 2);
    const spot = c.createRadialGradient(length, 0, 0.5, length, 0, 6);
    oval(c, length, 0, 6, 6, sheen(spot, ['#ffffff', '#ffffea', '#ffdd6dda', '#ff840000']));
  }
  c.restore();
}

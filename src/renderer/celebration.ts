import { BOARD_HEIGHT, BOARD_WIDTH, FRAME_THICKNESS, Point } from '../types/game';
import { Pen, sheen } from './finishes';
import { getSprite } from './spriteAtlas';
import { paintSprite } from './lighting';

// Lit face, reverse and folded edge of each paper stock.
const paper = [
  ['#ffab8f', '#dc755a', '#b55141'],
  ['#9fc9bd', '#518986', '#3f6866'],
  ['#ffebae', '#e3b559', '#bb8947'],
  ['#fff8d3', '#f1cc81', '#b88742'],
];
const tau = 2 * Math.PI;
const perSide = 12;
const random = (min: number, max: number) => min + Math.random() * (max - min);

export function createCelebration(goal: Point, reducedMotion: boolean) {
  const headroom = Math.min(1, goal.y / 385);
  const pieces = Array.from({ length: reducedMotion ? 0 : 2 * perSide }, (_, i) => {
    // Stratify the spread to keep both sides of the goal visible even in a small burst.
    const side = i % 2 ? 1 : -1;
    const room = side < 0 ? goal.x : BOARD_WIDTH - goal.x;
    const spread = (Math.floor(i / 2) + Math.random()) / perSide;
    const angle = spread * 1.35;
    const dx = side * Math.sin(angle), dy = -Math.cos(angle);
    const speed = random(330, 700);
    return {
      x: dx * 36,
      y: dy * 36,
      vx: dx * Math.min(speed * 0.62, Math.max(0, room - 74) * 2.6),
      vy: dy * speed * headroom,
      fallSpeed: random(95, 160),
      delay: random(0, 0.17),
      duration: random(1.55, 2.2),
      size: random(0.56, 0.92),
      phase: random(0, tau),
      spin: random(3, 8) * (Math.random() < 0.5 ? -1 : 1),
      color: paper[(i + Math.floor(i / 4)) % paper.length],
      shape: i % 9 === 2 ? 'curl' : i % 5 === 1 ? 'dot' : 'strip',
    };
  });
  return { x: goal.x, y: goal.y, age: 0, duration: reducedMotion ? 0.7 : 2.4, pieces };
}

export type Celebration = ReturnType<typeof createCelebration>;
type Piece = Celebration['pieces'][number];

// Integrate linear drag analytically. Fast paper shoots out, loses speed,
// then drifts sideways as it tumbles down at its own terminal velocity.
export function paperPose(p: Piece, t: number) {
  const travel = (1 - Math.exp(-2.6 * t)) / 2.6;
  const phase = p.phase + p.spin * t;
  const drift = Math.min(1, t * 1.5);
  return {
    x: p.x + p.vx * travel + drift * 16 * Math.sin(phase),
    y: p.y + p.vy * travel + p.fallSpeed * (t - travel) + drift * 5 * Math.sin(phase * 2),
    angle: p.phase + p.spin * (travel + t * 0.34) + 0.5 * Math.sin(phase),
    tilt: Math.cos(phase * 1.7),
    alpha: Math.max(0, Math.min(1, t * 22, (p.duration - t) / 0.46)),
  };
}

function drawPaper(ctx: Pen, piece: Piece, t: number) {
  const { x, y, angle, tilt, alpha } = paperPose(piece, t);
  const [light, face, back] = piece.color;
  const curl = piece.shape === 'curl';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(piece.size, piece.size * (curl ? 1 : 0.18 + 0.82 * Math.abs(tilt)));
  ctx.globalAlpha = alpha;
  const path = new Path2D();
  if (curl) {
    // A ribbon turns over twice, exposing its darker underside at the bends.
    const bend = 12 + tilt * 4;
    path.moveTo(-14, -2);
    path.bezierCurveTo(-4, -bend - 2, 4, bend - 2, 14, -2);
    path.lineTo(14, 2);
    path.bezierCurveTo(4, bend + 2, -4, 2 - bend, -14, 2);
    path.closePath();
  } else if (piece.shape === 'dot') {
    path.arc(0, 0, 4.3, 0, tau);
  } else {
    path.roundRect(-7, -3.1, 14, 6.2, 0.85);
  }

  const scale = ctx.canvas.width / BOARD_WIDTH;
  ctx.shadowOffsetX = 3 * scale;
  ctx.shadowOffsetY = 5 * scale;
  ctx.shadowBlur = 3.5 * scale;
  ctx.shadowColor = '#46241755';
  ctx.fillStyle = curl
    ? sheen(ctx.createLinearGradient(-14, 0, 14, 0), [face, light, face, back, face, light, face])
    : sheen(ctx.createLinearGradient(-3, -4, 3, 4), tilt > 0 ? [light, face, face] : [face, face, back]);
  ctx.fill(path);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#65340e42';
  ctx.lineWidth = 0.65;
  ctx.stroke(path);
  ctx.restore();
}

function drawChime(ctx: Pen, age: number, still: boolean) {
  const glow = ctx.createRadialGradient(0, 0, 16, 0, 0, 95);
  glow.addColorStop(0, '#fff5a22b');
  glow.addColorStop(0.45, '#ffe1809e');
  glow.addColorStop(1, '#ffc14c00');
  const duration = still ? 0.7 : 1.6;
  ctx.globalAlpha = Math.max(0, 1 - (age / duration) ** 2);
  ctx.fillStyle = glow;
  ctx.fillRect(-95, -95, 190, 190);

  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const t = still ? age / duration : (age - i * 0.14) / duration;
    if (t < 0 || t >= 1) continue;
    const r = still ? 35 + i * 10 : 31 + (1 - (1 - t) ** 2) * 21 - i * 7;
    ctx.globalAlpha = (1 - t ** 3) * 0.9;
    ctx.beginPath();
    for (const a of [0, Math.PI]) {
      ctx.moveTo(r * Math.cos(a - 0.72), r * Math.sin(a - 0.72));
      ctx.arc(0, 0, r, a - 0.72, a + 0.72);
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#bd781e';
    ctx.stroke();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#ffed99';
    ctx.stroke();
  }

  // Stagger the small foil glints along the upper edge of the burst.
  for (let i = 0; i < 7; i++) {
    const t = still ? age / duration : (age - (i * 3 % 7) * 0.085) / 1.1;
    if (t <= 0 || t >= 1) continue;
    const a = -Math.PI + (i + 0.5) * Math.PI / 7;
    const d = 42 + (i % 3) * 12 + (still ? 0 : t * 18);
    ctx.save();
    ctx.translate(d * Math.cos(a), d * Math.sin(a));
    const s = still ? 0.56 : Math.sin(t * Math.PI) * .64;
    ctx.scale(s, s);
    ctx.globalAlpha = still ? 1 - t : 1;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    for (let k = 0; k < 4; k++) {
      ctx.quadraticCurveTo(1, -1, 10, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.fillStyle = '#fff8c8';
    ctx.fill();
    ctx.strokeStyle = '#df9f32';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawCelebration(ctx: Pen, burst: Celebration, basket = false) {
  ctx.save();
  ctx.beginPath();
  const inset = FRAME_THICKNESS;
  ctx.rect(inset, inset, BOARD_WIDTH - 2 * inset, BOARD_HEIGHT - 2 * inset);
  ctx.clip();
  ctx.translate(burst.x, burst.y);
  // The small chime sits on the winning basket's rim only during the
  // celebration, so it never looks like a second strike target in Build.
  const bell = basket && getSprite('bell');
  if (bell && burst.y > inset + 82) {
    ctx.translate(burst.x + 70 > BOARD_WIDTH - inset ? -38 : 38, -57);
    ctx.globalAlpha = Math.max(0, Math.min(1, (burst.duration - burst.age) / .32));
    paintSprite(ctx, bell, -22, -22, 52, 52, 'both', 16, false);
  }
  if (burst.age < 1.8) drawChime(ctx, burst.age, !burst.pieces.length);
  for (const piece of burst.pieces) {
    const t = burst.age - piece.delay;
    if (t > 0 && t < piece.duration) drawPaper(ctx, piece, t);
  }
  ctx.restore();
}

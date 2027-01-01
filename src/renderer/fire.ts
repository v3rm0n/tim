import { burnSeconds, wick } from '../engine/fire';
import { fusePoint } from '../engine/geometry';
import { RuntimePartState } from '../types/game';
import { type BakedSprite, oval, paint, Pen, sheen } from './finishes';
import { jetFrame, smokeTexture } from './fireTextures';
import { getSprite } from './spriteAtlas';

export function glow(c: Pen, x: number, y: number, radius: number) {
  const falloff = c.createRadialGradient(x, y, 0, x, y, radius);
  falloff.addColorStop(0, '#fff3aee8');
  falloff.addColorStop(0.17, '#ffb737b8');
  falloff.addColorStop(0.48, '#ff971e36');
  falloff.addColorStop(1, '#ff781000');
  oval(c, x, y, radius, radius, falloff);
}

export function smoke(c: Pen, i: number, x: number, y: number, r: number, opacity: number) {
  if (opacity <= 0) return;
  const alpha = c.globalAlpha;
  c.globalAlpha *= opacity;
  c.drawImage(smokeTexture(i), x - r, y - r, 2 * r, 2 * r);
  c.globalAlpha = alpha;
}

// Reconstruct the short-lived particles from emission time. Pausing, skipping
// frames or changing playback speed always leaves the same trail on the board.
function embers(c: Pen, time: number, jet: boolean, dx = 0, dy = 0, cooling = 0) {
  c.save();
  c.lineCap = 'round';
  const last = Math.floor(time * 80);
  for (let i = last; i >= 0 && i > last - 16; i--) {
    const age = time - i / 80 + cooling;
    const angle = i * 2.4 + Math.sin(i * 7.31) * 0.45;
    const speed = 0.8 + 0.2 * Math.cos(i * 4.77);
    const life = age / (0.19 * speed);
    if (life >= 1) continue;
    const vx = Math.sin(angle) * (jet ? 114 : 198) * speed;
    const vy = jet ? 510 * speed : (Math.cos(angle) * 165 - 104) * speed;
    const x = vx * age - dx * (age - cooling);
    const y = vy * age - dy * (age - cooling) + 360 * age * age;
    const streak = Math.min(age, 0.037 * (1 - life));
    const tailX = x - vx * streak, tailY = y - (vy + 720 * age) * streak;
    c.globalAlpha = 1 - life * life;
    const gold = c.createLinearGradient(tailX, tailY, x, y);
    gold.addColorStop(0, '#ff691300');
    gold.addColorStop(0.55, '#e95c0c');
    gold.addColorStop(1, '#ffad1b');
    c.strokeStyle = gold;
    c.lineWidth = 2.4 - life;
    c.beginPath();
    c.moveTo(tailX, tailY);
    c.lineTo(x, y);
    c.stroke();
    oval(c, x, y, 0.8, 0.8, '#fffbd6');
  }
  c.restore();
}

export function drawFuseFire(c: Pen, p: RuntimePartState, width: number) {
  const cooling = p.burstAge ?? 0;
  if (!p.powered && (p.burstAge === undefined || cooling >= 0.5)) return;
  const progress = p.animProgress ?? 0;
  const point = fusePoint(p, progress);
  const duration = burnSeconds(width);
  const t = progress * duration;
  const speed = (p.flipped ? -width : width) / duration;
  const dx = Math.cos(p.angle) * speed, dy = Math.sin(p.angle) * speed;
  c.save();
  c.translate(point.x - p.x, point.y - p.y);
  for (let i = Math.floor(t * 20); i >= 0 && i > (t + cooling - 0.5) * 20; i--) {
    const lag = t - i / 20;
    const age = lag + cooling;
    smoke(c, i, -dx * lag + Math.sin(i * 7) * age * 18, -dy * lag - age * 80,
      6 + age * 34, 0.54 * (1 - age * 2));
  }
  if (cooling < 0.13) {
    c.save();
    c.globalAlpha = 1 - cooling / 0.13;
    glow(c, 0, -2, 26 + Math.sin(41 * t) * 2);
    // Let the flame climb away from the braid, even on a reversed fuse.
    c.transform(1, 0, -dx / 300, -1, 0, 0);
    c.drawImage(jetFrame(t), -9, -1, 18, 19 + 3 * Math.sin(t * 30));
    const coal = c.createRadialGradient(0, 1, 1, 0, 0, 6);
    oval(c, 0, 0, 6, 6, sheen(coal, ['#ffffff', '#fff8a0', '#ff981a', '#f6370700']));
    c.restore();
  }
  embers(c, t, false, dx, dy, cooling);
  c.restore();
}

// The nozzle ends at row 304 of the 4x sprite. Remove the spent match
// between the fins from both the casing and its cast shadow.
const nozzle = 32;
let casing: BakedSprite | undefined;
export function litRocket() {
  const rocket = getSprite('rocket');
  if (!rocket) return null;
  return casing ??= paint(40, 88, c => {
    c.drawImage(rocket, 0, 0, 40, 88);
    c.clearRect(14, 44 + nozzle, 12, 12);
  });
}

export function drawExhaust(c: Pen, p: RuntimePartState) {
  const t = p.animProgress ?? 0;
  const cooling = p.burstAge ?? 0;
  if (cooling >= 0.36) return;
  c.save();
  c.translate(0, nozzle);
  const speed = Math.min(540, 310 + t * 490);
  for (let i = Math.floor(t * 40); i >= 0 && i > (t + cooling - 0.36) * 40; i--) {
    const lag = t - i / 40;
    const age = lag + cooling;
    const drift = Math.sin(i * 1.7) * age * 33;
    smoke(c, i, drift, 10 + lag * speed + cooling * 80, 8 + age * 79, 0.8 * (1 - age / 0.36));
  }
  if (p.powered && !p.spent) {
    const thrust = Math.min(1, 0.35 + t * 5);
    glow(c, 0, 12, 35);
    embers(c, t, true);
    c.drawImage(jetFrame(t), -16, -1, 32, thrust * (64 + 3 * Math.sin(44 * t)));
  }
  c.restore();
}

export function drawCandleFire(c: Pen, p: RuntimePartState) {
  if (!p.powered) {
    const age = p.burstAge ?? 1;
    const origin = p.wickSmoke;
    if (!origin || age >= 0.6) return;
    // The gust carries the wisp away even if the candle tips or falls.
    for (let i = 0; i < 9; i++) {
      const t = age - i * 0.022;
      if (t <= 0) continue;
      const drift = 32 * (1 - Math.exp(-5 * t));
      const x = origin.x - p.x + Math.cos(origin.angle) * drift;
      const y = origin.y - p.y + Math.sin(origin.angle) * drift - t * (62 + 10 * Math.sin(20 * t));
      smoke(c, i, x, y, 4 + t * 28, 0.52 * (1 - age / 0.6));
    }
    return;
  }

  const tip = wick(p);
  c.save();
  c.translate(tip.x - p.x, tip.y - p.y);
  // Give adjacent candles different rhythms without using wall-clock time.
  let phase = 0;
  for (let i = 0; i < p.id.length; i++) phase = (31 * phase + p.id.charCodeAt(i)) & 255;
  const t = (p.spinAngle ?? 0) + phase * 0.37;
  const sway = 2.3 * Math.sin(5.3 * t) + 1.1 * Math.sin(13 * t);
  const h = 25 + 1.4 * Math.sin(11 * t) + Math.sin(18 * t);
  glow(c, 0, -9, h * 1.5);
  // A quiet flame bends near the tip while the blue foot hugs the wick.
  c.beginPath();
  c.moveTo(0, 1.5);
  c.bezierCurveTo(-11, 0, -3 + sway, -h * 0.65, sway, -h);
  c.bezierCurveTo(2 + sway, -h * 0.63, 12, -1, 0, 1.5);
  c.save();
  c.scale(1, 2.25);
  const body = c.createRadialGradient(0, -4, 1, sway * 0.6, -6, 6);
  c.fillStyle = sheen(body, ['#fffff8', '#fffdd9', '#ffec85', '#ffb52e', '#f67817af']);
  c.fill();
  c.restore();
  c.fillStyle = sheen(c.createLinearGradient(0, -7, 0, 1),
    ['#fff8cb00', '#fef2bb', '#a8bbf4', '#534283be']);
  c.fill();
  c.beginPath();
  c.moveTo(0, 1);
  c.quadraticCurveTo(-0.2, -2, 1, -3.4);
  c.strokeStyle = '#472922';
  c.lineWidth = 1.5;
  c.stroke();
  oval(c, 1, -3.4, 0.9, 1.1, '#f68624');
  c.restore();
}

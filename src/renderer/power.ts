import { LaserSegment, RuntimePartState } from '../types/game';
import { burnSeconds, flame, inReach, rocketTail } from '../engine/fire';
import { fusePoint, getLinkPortPos } from '../engine/geometry';
import { getPartDimensions, isSupply } from '../engine/partCatalog';
import { brass, oval, Pen, rect, screw, sheen } from './finishes';
import { getSprite } from './spriteAtlas';

export function light(c: Pen, x: number, y: number, spark: boolean, t: number) {
  c.save();
  c.translate(x, y);
  const r = spark ? 20 : 39;
  const glow = c.createRadialGradient(0, 0, 2, 0, 0, r);
  glow.addColorStop(0, '#ffcd53ce');
  glow.addColorStop(1, '#ffae3100');
  oval(c, 0, 0, r, r, glow);
  if (spark) {
    c.rotate(t * 19);
    for (let i = 0; i < 9; i++) {
      c.rotate(2.4);
      rect(c, -1, 4, 2, 4 + 5 * Math.sin(i + t * 26), 1, '#fff8b6');
    }
    oval(c, 0, 0, 5, 5, '#ff752b');
    oval(c, 0, 0, 3, 3, '#fffcdc');
  } else {
    const sway = Math.sin(t * 9) * 1.8 + Math.sin(t * 14);
    const tip = -14 + 1.3 * Math.sin(t * 11);
    c.beginPath();
    c.moveTo(sway, tip);
    c.bezierCurveTo(4 + sway, -6, 11, 9, 0, 12);
    c.bezierCurveTo(-11, 9, -4 + sway, -6, sway, tip);
    const fire = c.createRadialGradient(0, 4, 1, sway, -1, 15);
    fire.addColorStop(0, '#fffef3');
    fire.addColorStop(0.25, '#fff9ba');
    fire.addColorStop(0.47, '#ffca50f5');
    fire.addColorStop(1, '#f0802a3d');
    c.fillStyle = fire;
    c.fill();
    c.fillStyle = sheen(c.createLinearGradient(0, 5, 0, 12), ['#ffcc6a00', '#9279c8a8', '#393949']);
    c.fill();
    oval(c, 0, 10.5, 1, 1.6, '#773916');
  }
  c.restore();
}

export function drawFuse(c: Pen, p: RuntimePartState, icon: boolean, cast: boolean) {
  const width = getPartDimensions('fuse', p.props).width;
  const start = -width / 2, end = width / 2;
  const progress = p.animProgress ?? 0;
  c.rotate(p.angle);
  if (cast) return;
  c.save();
  if (p.flipped) c.scale(-1, 1);
  const braid = getSprite('braid'), match = getSprite('match');
  if (braid && match) {
    // Repeat the braid at its natural pitch, including a partial final turn.
    const scale = Math.hypot(c.getTransform().a, c.getTransform().b);
    c.shadowColor = '#43231377';
    c.shadowOffsetY = 3 * scale;
    c.shadowBlur = 4 * scale;
    for (let x = start; x < end; x += 63) {
      const span = Math.min(end - x, 63);
      c.drawImage(braid, 0, 0, braid.width * span / 63, braid.height, x, -4.5, span + 0.3, 9);
    }
    if (progress) {
      const char = sheen(c.createLinearGradient(0, -4, 0, 4),
        ['#211b18bc', '#382e287a', '#281e19a8', '#211918d9']);
      rect(c, start, -4, progress * width, 8, 4, char);
    }
    c.drawImage(match, start - 8, -6, 30, 12);
    c.shadowColor = 'transparent';
    if (progress) {
      const spent = sheen(c.createLinearGradient(0, -6, 0, 6), ['#211911d9', '#534841cc', '#1d1814ed']);
      rect(c, start - 7.5, -5.8, 17, 11.6, [6, 0, 0, 6], spent);
    }
  }
  rect(c, end - 9, -7, 13, 14, 3, sheen(c.createLinearGradient(0, -7, 0, 7), brass));
  screw(c, end, 0, 4);
  if (p.triggered) oval(c, end, 0, 3.5, 3.5, '#70ffdf');
  if (p.powered && !icon) light(c, start + progress * width, 0, true, progress * burnSeconds(width));
  c.restore();
  if (icon) return;
  if (Math.cos(p.angle) < 0) c.rotate(Math.PI);
  rect(c, -23, 9, 46, 16, 6, '#493726e6');
  c.font = 'bold 11px system-ui';
  c.textAlign = 'center';
  c.fillStyle = '#fff2cd';
  c.fillText(Number(((1 - progress) * burnSeconds(width)).toFixed(2)) + ' s', 0, 21);
}

export function drawSockets(c: Pen, parts: RuntimePartState[], build: boolean, beams: LaserSegment[]) {
  for (const p of parts) {
    if (build && (p.type === 'fuse' || p.type === 'rocket' || (p.type === 'candle' && !p.powered))) {
      const start = p.type === 'rocket' ? rocketTail(p) : p.type === 'candle' ? flame(p) : fusePoint(p, 0);
      if (beams.some(s => s.focused && inReach(start, { x: s.x2, y: s.y2 })) ||
        parts.some(other => other.type === 'candle' ? other !== p && inReach(start, flame(other)) :
        other !== p && other.type === 'fuse' && inReach(start, fusePoint(other, 1)))) {
        c.beginPath();
        c.arc(start.x, start.y, 13, 0, 2 * Math.PI);
        c.strokeStyle = '#218374';
        c.lineWidth = 2.5;
        c.stroke();
      }
    }
    if (!isSupply(p.type) && p.supplied === undefined && !p.props?.requiresPower) continue;
    const port = getLinkPortPos(p, 'power');
    const on = isSupply(p.type) ? p.powered : p.supplied;
    c.save();
    c.translate(port.x, port.y);
    oval(c, 0, 1, 11, 11, '#53422f');
    oval(c, 0, 0, 11, 11, sheen(c.createLinearGradient(-7, -9, 7, 9), brass));
    oval(c, 0, 0, 9, 9, sheen(c.createRadialGradient(-3, -4, 0, 0, 0, 10),
      on ? ['#fff6bb', '#ffd562', '#e4a42a'] : ['#64625a', '#3b3b35', '#211f1a']));
    c.fillStyle = on ? '#422b11' : '#ffc850';
    c.fill(new Path2D('M 2 -8 L -5 1 H -1 L -2 8 L 5 -1 H 1 Z'));
    c.restore();
  }
}

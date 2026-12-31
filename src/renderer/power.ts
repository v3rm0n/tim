import { LaserSegment, RuntimePartState } from '../types/game';
import { interfaceColors } from '../interfaceColors';
import { burnSeconds, flame, inReach, rocketTail } from '../engine/fire';
import { fusePoint, getLinkPortPos, selectionFrame } from '../engine/geometry';
import { getPartDimensions, isSupply } from '../engine/partCatalog';
import { brass, oval, Pen, rect, screw, sheen } from './finishes';
import { drawSocket } from './cable';
import { drawFuseFire } from './fire';
import { getSprite } from './spriteAtlas';

export function drawFuse(c: Pen, p: RuntimePartState, icon: boolean, cast: boolean) {
  const width = getPartDimensions('fuse', p.props).width;
  const start = -width / 2, end = width / 2;
  const progress = p.animProgress ?? 0;
  if (cast) return;
  c.save();
  c.rotate(p.angle);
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
        ['#211b18cc', '#30282796', '#281e19b8', '#211918e0']);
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
  if (p.powered && !icon) {
    // Threads just behind the burn front stay incandescent as they char.
    const front = start + progress * width;
    const back = Math.max(start - 6, front - 19);
    rect(c, back, -4, front - back, 8, 3, sheen(c.createLinearGradient(back, 0, front, 0),
      ['#b52e0400', '#ce320556', '#ff6105ae', '#ffc936']));
    for (let x = start + Math.floor(progress * width / 3) * 3; x > back; x -= 3) {
      const heat = (x - back) / (front - back);
      oval(c, x, 2.7 * Math.sin(x * 1.4), 1.4 * heat, heat, '#ffb629');
    }
  }
  if (p.triggered) {
    const lens = c.createRadialGradient(end - 1, -1, 0, end, 0, 3.5);
    oval(c, end, 0, 3.5, 3.5, sheen(lens, ['#f3ffff', '#83ffe5', '#26a58d', '#19635e']));
  }
  c.restore();
  if (icon) return;
  drawFuseFire(c, p, width);
  c.rotate(p.angle);
  if (Math.cos(p.angle) < 0) c.rotate(Math.PI);
  rect(c, -23, 9, 46, 16, 6, '#493726e6');
  c.font = 'bold 11px system-ui';
  c.textAlign = 'center';
  c.fillStyle = '#fff2cd';
  c.fillText(Number(((1 - progress) * burnSeconds(width)).toFixed(2)) + ' s', 0, 21);
}

function drawMissingPower(c: Pen, part: RuntimePartState, pointAtPart: boolean) {
  const { halfHeight } = selectionFrame(part);
  const radius = pointAtPart ? 16 : 12;
  c.save();
  c.translate(part.x, Math.max(radius + 28, part.y - halfHeight - radius - 7));
  c.fillStyle = '#fffaf0';
  c.strokeStyle = interfaceColors.power;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  if (pointAtPart) {
    c.beginPath();
    c.moveTo(-6, radius - 1);
    c.lineTo(0, radius + 9);
    c.lineTo(6, radius - 1);
    c.fillStyle = interfaceColors.power;
    c.fill();
  }
  c.beginPath();
  c.moveTo(2, -7);
  c.lineTo(-5, 1);
  c.lineTo(0, 1);
  c.lineTo(-2, 7);
  c.lineTo(5, -1);
  c.lineTo(0, -1);
  c.closePath();
  c.stroke();
  c.beginPath();
  c.moveTo(-7, -7);
  c.lineTo(7, 7);
  c.stroke();
  c.restore();
}

export function drawSockets(c: Pen, parts: RuntimePartState[], build: boolean, beams: LaserSegment[],
  signals: ReadonlyMap<string, boolean>, powerWarnings?: ReadonlySet<string>) {
  for (const p of parts) {
    if (build && (p.type === 'fuse' || p.type === 'rocket' || (p.type === 'candle' && !p.powered))) {
      const start = p.type === 'rocket' ? rocketTail(p) : p.type === 'candle' ? flame(p) : fusePoint(p, 0);
      if (beams.some(s => s.focused && inReach(start, { x: s.x2, y: s.y2 })) ||
        parts.some(other => other.type === 'candle' ? other !== p && inReach(start, flame(other)) :
        other !== p && other.type === 'fuse' && inReach(start, fusePoint(other, 1)))) {
        c.beginPath();
        c.arc(start.x, start.y, 13, 0, 2 * Math.PI);
        c.strokeStyle = interfaceColors.tealDark;
        c.lineWidth = 2.5;
        c.stroke();
      }
    }
    const signal = signals.get(p.id);
    if (signal !== undefined) drawSocket(c, getLinkPortPos(p, 'wire'), 'wire', signal);
    if (!isSupply(p.type) && p.supplied === undefined && !p.props?.requiresPower) continue;
    const on = isSupply(p.type) ? p.powered : p.supplied;
    drawSocket(c, getLinkPortPos(p, 'power'), 'power', !!on);
    if (p.props?.requiresPower && !p.supplied) drawMissingPower(c, p, powerWarnings?.has(p.id) ?? false);
  }
}

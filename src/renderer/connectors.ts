import { loosePlug, senderPin, type Ports } from '../engine/connectors';
import { getLinkPortPos } from '../engine/geometry';
import { isSupply, PART_CATALOG } from '../engine/partCatalog';
import type { Point, RuntimePartState } from '../types/game';
import { amber, drawLead, petrol } from './cable';
import { brass, oval, type Pen, rect, sheen } from './finishes';

function glow(c: Pen, x: number, y: number, power: boolean, radius: number) {
  const halo = c.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, power ? '#fff29f' : '#ddfff5');
  halo.addColorStop(0.52, power ? '#ffb22496' : '#6bffdf96');
  halo.addColorStop(1, power ? '#ffb22400' : '#6bffdf00');
  oval(c, x, y, radius, radius, halo);
}

function bolt(c: Pen, active: boolean) {
  c.fillStyle = active ? '#fffde0' : '#82501f';
  c.fill(new Path2D('M 2 -6 L -4.5 0.8 H -0.8 L -2 6 L 4.5 -0.8 H 0.8 Z'));
}

// Recessed sockets have a rolled metal lip and an inner bevel with the
// opposite lighting. Keep both slots readable even on the small tray icons.
function outlet(c: Pen, p: Point, plugged: boolean, active: boolean) {
  c.save();
  c.translate(p.x, p.y);
  oval(c, 1, 2, 14, 14, '#4d2a1485');
  oval(c, 0, 0, 13.6, 13.6, '#754621');
  oval(c, 0, 0, 13, 13, sheen(c.createLinearGradient(-7, -13, 7, 13), brass));
  oval(c, 0, 0, 11.2, 11.2, sheen(c.createLinearGradient(-5, -12, 5, 12), ['#5b2c10', '#ae702c', '#fff1be']));
  oval(c, 0, 0, 9.9, 9.9, sheen(c.createLinearGradient(-3, -10, 4, 9), ['#b77832', '#e9b766', '#ffd989']));
  if (active) glow(c, 0, 0, true, 23);
  if (plugged) {
    rect(c, -10, -8, 21, 18, 4, '#633612');
    rect(c, -10, -9, 20, 17, 4, sheen(c.createLinearGradient(-3, -9, 3, 9), amber));
    rect(c, -8, -7, 16, 14, 3, active ? '#df8f22' : '#edbc70');
    bolt(c, active);
  } else {
    for (const x of [-4, 4]) {
      rect(c, x - 1.8, -4.5, 3.6, 10, 1.2, '#fff0b6');
      rect(c, x - 1.6, -5, 3.2, 9.4, 1, '#38200f');
    }
  }
  c.restore();
}

function plug(c: Pen, part: RuntimePartState, icon: boolean) {
  const { start, first, last, port, angle } = loosePlug(part, icon);
  const path = new Path2D();
  path.moveTo(start.x, start.y);
  path.bezierCurveTo(first.x, first.y, last.x, last.y, port.x, port.y);
  drawLead(c, 'power', path, false, icon);
  plugHead(c, port, angle);
}

function plugHead(c: Pen, port: Point, angle: number) {
  c.save();
  c.translate(port.x, port.y);
  c.rotate(angle);
  c.translate(-4, 0);
  const light = Math.cos(angle) - 0.84 * Math.sin(angle) < 0 ? -1 : 1;
  const gold = sheen(c.createLinearGradient(0, -8 * light, 0, 8 * light), amber);
  rect(c, -9, -6, 19, 17, 3, '#4d2a1466');
  for (const y of [-4.6, 4.6]) {
    const metal = sheen(c.createLinearGradient(0, y - 1.7 * light, 0, y + 1.7 * light), brass);
    rect(c, 6, y - 2, 14, 4, 1.8, '#67411e');
    rect(c, 6, y - 1.7, 13.5, 3.2, 1.5, metal);
  }
  for (const x of [-16, -13, -10]) rect(c, x, -4, 2.6, 8, 1.1, gold);
  rect(c, -10, -7, 17, 14, [6, 1, 1, 6], '#76441d');
  rect(c, -9.5, -6.5, 16, 13, [6, 1, 1, 6], gold);
  rect(c, -6, -4.5, 10, 9, [3, 1, 1, 3], '#a35b1259');
  rect(c, 5, -9, 4, 18, 1.2, '#794111');
  rect(c, 5.6, -8.7, 2.8, 17.4, 1, gold);
  c.restore();
}

function pin(c: Pen, part: RuntimePartState, connected: boolean, active: boolean) {
  const { base, angle } = senderPin(part);
  pinHead(c, base, angle, connected, active);
}

function pinHead(c: Pen, base: Point, angle: number, connected: boolean, active: boolean) {
  c.save();
  c.translate(base.x, base.y);
  c.rotate(angle);
  if (active) glow(c, 10, 0, false, 17);
  const light = Math.cos(angle) < 0 ? -1 : 1;
  const metal = sheen(c.createLinearGradient(0, -2 * light, 0, 2 * light), brass);
  rect(c, -2, -4, 13, 12, 3, '#45291265');
  rect(c, 6, -2.5, 15, 5, 2.4, '#68411e');
  rect(c, 6, -2, 14.6, 3.8, 1.9, metal);
  if (!connected) oval(c, 19, 0, 2.5, 2.4, metal);
  rect(c, -2, -6, 11, 12, 2, sheen(c.createLinearGradient(0, -6 * light, 0, 6 * light), petrol));
  rect(c, -2, -7, 3, 14, 1, sheen(c.createLinearGradient(0, -7 * light, 0, 7 * light), brass));
  rect(c, 7, -5, 2, 10, 1, active ? '#c8fff3' : '#133e40');
  if (connected) {
    rect(c, 14, -3.2, 5, 6.4, 1.5, sheen(c.createLinearGradient(0, -3, 0, 3), petrol));
    if (active) rect(c, 15, -2.2, 2.5, 4.4, 1, '#baffea');
  }
  c.restore();
}

export function drawLeadIcon(c: Pen, type: 'wire' | 'power') {
  const path = new Path2D('M 13 24 C 6 55 42 57 42 33 Q 42 26 46 20');
  drawLead(c, type, path, false, true);
  for (const [x, y, angle] of [[13, 24, -1.35], [46, 20, -1.08]]) {
    c.save();
    c.translate(x, y);
    c.scale(0.82, 0.82);
    if (type === 'power') plugHead(c, { x: 0, y: 0 }, angle);
    else pinHead(c, { x: 0, y: 0 }, angle, false, false);
    c.restore();
  }
}

function jack(c: Pen, p: Point, connected: boolean, active: boolean) {
  c.save();
  c.translate(p.x, p.y);
  oval(c, 1, 1.7, 10.6, 10.6, '#321e1380');
  oval(c, 0, 0, 10, 10, '#193f40');
  oval(c, 0, 0, 9.6, 9.6, sheen(c.createLinearGradient(-5, -10, 5, 10), petrol));
  oval(c, 0, 0, 7.5, 7.5, '#133638');
  if (active) glow(c, 0, 0, false, 21);
  const porcelain = sheen(c.createLinearGradient(-4, -7, 4, 7), ['#d3cdbf', '#fffef3', '#fbf7ea', '#b6b4a4']);
  oval(c, 0, 0, 7, 7, active ? '#cbfff4' : porcelain);
  oval(c, 0, 0, 4.8, 4.8, '#867e68');
  oval(c, 0, 0, 4.3, 4.3, '#171816');
  if (connected) {
    oval(c, 0, 0, 4, 4, sheen(c.createLinearGradient(-2, -4, 2, 4), petrol));
    oval(c, 0, 0, 2.8, 2.8, active ? '#c0fff3' : '#245253');
    oval(c, -1, -1.5, 1.1, 0.7, '#fffefda0');
  }
  c.restore();
}

// A present but false signal means a wire is attached and resting.
export function drawConnectors(c: Pen, p: RuntimePartState, ports: Ports, poweredLink: boolean, signal?: boolean, icon = false) {
  if (p.exited || (p.popped && signal === undefined)) return;
  if (ports.power && isSupply(p.type)) {
    outlet(c, getLinkPortPos(p, 'power'), poweredLink, !icon && !!p.powered);
  } else if (ports.power) {
    const port = getLinkPortPos(p, 'power');
    if (poweredLink) {
      c.save();
      c.translate(port.x, port.y);
      if (p.supplied) glow(c, 0, 0, true, 18);
      rect(c, -8, -7, 16, 15, 4, '#69401e');
      rect(c, -7.5, -7, 15, 14, 4, sheen(c.createLinearGradient(-4, -8, 4, 8), amber));
      bolt(c, !!p.supplied);
      c.restore();
    } else {
      oval(c, port.x, port.y, 4.3, 4.3, '#714722');
      plug(c, p, icon);
    }
  }
  if (!ports.wire) return;
  if (PART_CATALOG[p.type].wireSource) pin(c, p, signal !== undefined, !!p.triggered);
  else jack(c, getLinkPortPos(p, 'wire'), signal !== undefined, !!signal);
}

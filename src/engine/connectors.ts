import { BOARD_HEIGHT, BOARD_WIDTH, FRAME_THICKNESS, type LevelDefinition, type PartInstance,
  type PartLink, type Point, type RuntimePartState } from '../types/game';
import { getLinkPortPos, hitTestPart, selectionFrame } from './geometry';
import { acceptsWire, isSupply, PART_CATALOG, takesPower } from './partCatalog';

export type Lead = 'wire' | 'power';
export type Ports = Record<Lead, boolean>;
type PortPart = Pick<PartInstance, 'type' | 'props'> & { id?: string };
export type PortsFor = (part: PortPart) => Ports;

export function availablePorts(part: PortPart): Ports {
  return {
    power: isSupply(part.type) || takesPower(part.type),
    wire: !!PART_CATALOG[part.type].wireSource || acceptsWire(part),
  };
}

// Use the whole puzzle, including pieces still in the tray. A device starting
// or stopping during a run must never change which connectors it has.
export function workshopPorts(level?: LevelDefinition, links = level?.links ?? []): PortsFor {
  // Shared puzzles omit missing leads. Keep those sockets available to rebuild.
  if (!level || level.act === 'custom') return availablePorts;
  const needsSupply = [...level.parts, ...level.inventory].some(p => p.props?.requiresPower);
  const fixed = new Set(level.parts.map(p => p.id));
  const signalIds = new Set(level.signalPorts?.fixed);
  const powerIds = new Set<string>();
  // Keep the ends of installed leads and older saved builds visible.
  for (const link of links) {
    if (link.type !== 'wire' && link.type !== 'power') continue;
    const ids = link.type === 'wire' ? signalIds : powerIds;
    ids.add(link.fromId);
    ids.add(link.toId);
  }
  return part => {
    const { type, id } = part;
    const usesPower = isSupply(type) ? needsSupply : !!part.props?.requiresPower;
    const traySignal = (!id || !fixed.has(id)) && !!level.signalPorts?.inventory?.includes(type);
    const ports = availablePorts(part);
    return {
      power: ports.power && (usesPower || (id !== undefined && powerIds.has(id))),
      wire: ports.wire && (traySignal || (id !== undefined && signalIds.has(id))),
    };
  };
}

export function senderPin(part: RuntimePartState) {
  const base = getLinkPortPos(part, 'wire');
  const angle = part.type === 'fuse' ? part.angle + (part.flipped ? Math.PI : 0)
    : part.type === 'balloon' ? 0.53 + (part.tethered ? part.angle : 0) : 0;
  const port = { x: base.x + 17 * Math.cos(angle), y: base.y + 17 * Math.sin(angle) };
  return { base, angle, port };
}

// Follow the housing, including its flip, but keep the plug inside the frame
// when a piece is against an edge. The motor's flip only reverses its shaft.
export function loosePlug(part: RuntimePartState, icon = false) {
  const start = getLinkPortPos(part, 'power');
  const dir = part.flipped && part.type !== 'motor' ? -1 : 1;
  const wide = part.type === 'motor' || part.type === 'fan';
  const c = Math.cos(part.angle), s = Math.sin(part.angle);
  const dx = dir * (part.type === 'motor' ? 33 : 43);
  const dy = part.type === 'fan' ? 22 : part.type === 'motor' ? 36 : 26;
  let angle = part.angle + (dir < 0 ? Math.PI : 0) - dir * 0.39;
  const port = { x: start.x + dx * c - dy * s, y: start.y + dx * s + dy * c };
  const first = { x: start.x + (wide ? dir * 19 * c : 0) - 30 * s,
    y: start.y + (wide ? dir * 19 * s : 0) + 30 * c };
  const margin = FRAME_THICKNESS + 18;
  if (!icon && (port.x < margin || port.x > BOARD_WIDTH - margin || port.y < margin || port.y > BOARD_HEIGHT - margin)) {
    // At a bottom corner the open side leaves the hub exposed.
    const side = part.x > BOARD_WIDTH - margin - 66 ? -1 : part.x < margin + 66 ? 1 : Math.sign(dx * c - dy * s) || 1;
    port.x = part.x + side * 66;
    port.y = Math.max(margin, Math.min(BOARD_HEIGHT - margin, start.y + 21));
    angle = side === 1 ? -0.25 : Math.PI + 0.25;
    first.x = start.x + side * 12;
    first.y = Math.min(BOARD_HEIGHT - FRAME_THICKNESS, start.y + 35);
  }
  const last = { x: port.x - 33 * Math.cos(angle), y: port.y - 33 * Math.sin(angle) };
  return { start, first, last, port, angle };
}

export function connectorPoint(part: RuntimePartState, type: Lead, links: PartLink[]): Point {
  if (type === 'wire' && PART_CATALOG[part.type].wireSource) return senderPin(part).port;
  if (type === 'power' && takesPower(part.type) && !links.some(l => l.type === 'power' && l.toId === part.id)) {
    return loosePlug(part).port;
  }
  return getLinkPortPos(part, type);
}

export interface Connector {
  part: RuntimePartState;
  type: Lead;
  port: Point;
}

// Expand only the sides with exposed hardware. The edit dial, toolbar and
// dashed outline need this clearance, but the physics and placement do not.
export function editFrame(part: RuntimePartState, links: PartLink[], ports = availablePorts(part)) {
  const { halfWidth, halfHeight, side } = selectionFrame(part);
  let left = -halfWidth, right = halfWidth, top = -halfHeight, bottom = halfHeight;
  let dial = Math.max(halfWidth, 48);
  for (const type of ['wire', 'power'] as const) {
    if (!ports[type]) continue;
    const port = connectorPoint(part, type, links);
    const x = port.x - part.x, y = port.y - part.y;
    const padding = type === 'power' ? 22 : PART_CATALOG[part.type].wireSource ? 12 : 16;
    left = Math.min(left, x - padding);
    right = Math.max(right, x + padding);
    top = Math.min(top, y - padding);
    bottom = Math.max(bottom, y + padding);
    if (Math.abs(y) < padding + 20) dial = Math.max(dial, side * x + padding + 19);
  }
  dial = Math.max(dial, side > 0 ? right : -left);
  return { left, right, top, bottom, side, handle: { x: part.x + side * dial, y: part.y } };
}

// Keep the center of small pieces free for moving them. Outside the housing
// the whole projecting pin or two-prong plug can be grabbed.
export function pickConnector(parts: RuntimePartState[], links: PartLink[], point: Point, padding = 0,
  portsFor: PortsFor = availablePorts) {
  let nearest: Connector | undefined;
  let best = Infinity;
  for (const part of parts) {
    const ports = portsFor(part);
    for (const type of ['wire', 'power'] as const) {
      if (!ports[type]) continue;
      const port = connectorPoint(part, type, links);
      const distance = Math.hypot(point.x - port.x, point.y - port.y);
      const extent = Math.hypot(port.x - part.x, port.y - part.y);
      const radius = type === 'power' || PART_CATALOG[part.type].wireSource ? 17 : 11;
      if (distance <= best && distance <= Math.min(extent * 0.75, Math.max(radius, padding))) {
        nearest = { part, type, port };
        best = distance;
      }
    }
  }
  return nearest;
}

// A precise hit on a *different* fitting must never activate the whole-part
// fallback (e.g. plugging a power lead into the motor's signal jack).
export function pickLeadTarget(type: Lead, valid: Set<string>, parts: RuntimePartState[], links: PartLink[],
  point: Point, ringRadius: number, portsFor: PortsFor = availablePorts) {
  const fitting = pickConnector(parts, links, point, 0, portsFor);
  if (fitting) return fitting.type === type && valid.has(fitting.part.id) ? fitting.part : undefined;
  let nearest: RuntimePartState | undefined;
  let body: RuntimePartState | undefined;
  for (const part of parts) {
    if (!valid.has(part.id)) continue;
    const port = connectorPoint(part, type, links);
    const distance = Math.hypot(point.x - port.x, point.y - port.y);
    if (distance <= ringRadius) {
      nearest = part;
      ringRadius = distance;
    }
    if (hitTestPart(point.x, point.y, part, 14)) body = part;
  }
  return nearest ?? body;
}

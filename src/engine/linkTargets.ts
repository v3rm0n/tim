import { LevelDefinition, LINK_TYPES, LinkType, PartInstance, PartLink, Point } from '../types/game';
import type { LinkDraft } from './boardInteraction';
import { connectorPoint, type PortsFor } from './connectors';
import { getLinkPortPos } from './geometry';
import { acceptsWire, isPullTarget, isSupply, isStrikeOnlyBell, PART_CATALOG, takesPower } from './partCatalog';

export type Side = -1 | 1;
type Route = Pick<PartLink, 'viaId' | 'viaIds'>;
export const routeIds = (link: Route) => link.viaIds?.slice() ?? (link.viaId ? [link.viaId] : []);
export const touches = (link: PartLink, id: string) =>
  link.fromId === id || link.toId === id || routeIds(link).includes(id);

export function hasRopeKnot(part: PartInstance) {
  return !!PART_CATALOG[part.type]?.ropeNode;
}

// Count committed connections, so undo, part deletion and old saves all
// agree without persisting a second copy of the remaining stock.
export function remainingLinks(level: LevelDefinition, links: PartLink[], type: LinkType) {
  const used = links.filter(l => l.type === type && !level.links.some(f => f.id === l.id));
  return Math.max(0, (level.linkInventory?.[type] ?? 0) - used.length);
}

function resolveRope(byId: Map<string, PartInstance>, link: PartLink) {
  const a = byId.get(link.fromId), b = byId.get(link.toId);
  if (!a || !b || a === b || !hasRopeKnot(a) || !hasRopeKnot(b)) return;
  const route = routeIds(link);
  if (route.some(id => byId.get(id)?.type !== 'pulley')) return;
  return { a, b, route };
}

// Older sandbox files can include ropes on balls and wires to scissors.
export function compatibleLinks(parts: PartInstance[], links: PartLink[]) {
  const byId = new Map(parts.map(p => [p.id, p]));
  return links.filter(l => {
    if (l.type === 'wire') return byId.get(l.toId)?.type !== 'scissors';
    return l.type !== 'rope' || !!resolveRope(byId, l);
  });
}

export function occupies(link: PartLink, part: PartInstance, side?: Side) {
  if (link.type !== 'rope') return false;
  const match = (end?: Side) => part.type !== 'seesaw' || (end ?? 1) === side;
  return (link.fromId === part.id && match(link.fromSide)) || (link.toId === part.id && match(link.toSide));
}

export interface LinkOption {
  type: LinkType;
  targets: Set<string>;
  fromSide?: Side;
}

function knotFree(part: PartInstance, fixed: PartLink[], side?: Side): boolean {
  if (part.type === 'pulley' || !hasRopeKnot(part)) return false;
  if (part.type === 'seesaw' && !side) return knotFree(part, fixed, -1) || knotFree(part, fixed, 1);
  return !fixed.some(link => occupies(link, part, side));
}

// Test the physical direction, independently of which end was tapped first.
// Factory inputs stay reserved. A power socket is separate from the control input.
function accepts(type: LinkType, a: PartInstance, b: PartInstance, fixed: PartLink[], aSide?: Side, bSide?: Side) {
  if (a.id === b.id) return false;
  if (type === 'rope') {
    if (!knotFree(a, fixed, aSide) || !knotFree(b, fixed, bSide) || isPullTarget(a.type)) return false;
    if (isPullTarget(b.type)) {
      return a.type === 'bucket' && !isStrikeOnlyBell(b) && !fixed.some(l => l.toId === b.id);
    }
    return a.type !== 'eye_hook' || b.type !== 'eye_hook';
  }
  if (type === 'power') {
    return isSupply(a.type) && takesPower(b.type) &&
      !fixed.some(l => l.type === 'power' && l.toId === b.id);
  }
  if (fixed.some(l => l.type !== 'power' && l.toId === b.id)) return false;
  const source = PART_CATALOG[a.type];
  if (type === 'belt') {
    if (fixed.some(l => l.type === 'belt' && l.fromId === a.id)) return false;
    return source.beltSource && PART_CATALOG[b.type].beltTarget && !(a.type === 'gear' && b.type === 'gear');
  }
  return source.wireSource && acceptsWire(b);
}

export function getValidLinkInfo(
  from: PartInstance, parts: PartInstance[], fixed: PartLink[] = [], fromSide?: Side, type?: LinkType, portsFor?: PortsFor
): LinkOption | null {
  for (const kind of type ? [type] : LINK_TYPES) {
    const lead = kind === 'wire' || kind === 'power';
    if (lead && portsFor && !portsFor(from)[kind]) continue;
    const targets = new Set<string>();
    for (const p of parts) {
      if (lead && portsFor && !portsFor(p)[kind]) continue;
      if (accepts(kind, from, p, fixed, fromSide) || accepts(kind, p, from, fixed, undefined, fromSide)) {
        targets.add(p.id);
      }
    }
    if (targets.size) return { type: kind, targets, fromSide };
  }
  return null;
}

export function linkOptions(part: PartInstance, parts: PartInstance[], fixed: PartLink[] = [], side?: Side, portsFor?: PortsFor) {
  const options: LinkOption[] = [];
  if (part.type === 'seesaw' && !side) {
    for (const end of [-1, 1] as const) {
      const option = getValidLinkInfo(part, parts, fixed, end, 'rope');
      if (option) options.push(option);
    }
  } else {
    for (const type of LINK_TYPES) {
      const option = getValidLinkInfo(part, parts, fixed, side, type, portsFor);
      if (option) options.push(option);
    }
  }
  return options;
}

export function disconnect(links: PartLink[], fixed: PartLink[], id: string) {
  if (fixed.some(l => l.id === id)) return links;
  return links.filter(l => l.id !== id);
}

// The minus signs on the board and the edit itself must agree. Repeating the
// endpoints removes a connection, unless the player picked a different route.
export function connectionToRemove(
  links: PartLink[], start: Pick<PartLink, 'type' | 'fromId' | 'fromSide'> & Route, toId: string, toSide?: Side
) {
  const same = links.find(l => {
    if (l.type !== start.type) return false;
    const forward = l.fromId === start.fromId && l.toId === toId;
    if (!forward && !(l.toId === start.fromId && l.fromId === toId)) return false;
    return ((forward ? l.fromSide : l.toSide) ?? 1) === (start.fromSide ?? 1) &&
      ((forward ? l.toSide : l.fromSide) ?? 1) === (toSide ?? 1);
  });
  if (!same || start.type !== 'rope') return same;
  const route = routeIds(start);
  if (!route.length) return same;
  const old = routeIds(same);
  if (same.fromId !== start.fromId) old.reverse();
  return route.length === old.length && route.every((id, i) => old[i] === id) ? same : undefined;
}

export interface LinkTarget {
  part: PartInstance;
  side?: Side;
  port: Point;
  remove: boolean;
}

export interface LinkStart extends LinkTarget {
  option: LinkOption;
}

// A fresh tray item adds a connection. Leave existing lines in place, even
// when starting from a shared outlet or a jack with several signal sources.
export function trayLinkStart(type: LinkType, parts: PartInstance[], links: PartLink[], installed: PartLink[], portsFor: PortsFor) {
  const starts: LinkStart[] = [];
  const fixed = type === 'rope' ? [...installed, ...links.filter(l => l.type === 'rope' && !installed.includes(l))] : installed;
  const lead = type === 'wire' || type === 'power';
  for (const part of parts) {
    if (type === 'rope' && !knotFree(part, fixed)) continue;
    const sides: (Side | undefined)[] = part.type === 'seesaw' ? [-1, 1] : [undefined];
    for (const side of sides) {
      const option = getValidLinkInfo(part, parts, fixed, side, type, portsFor);
      if (!option) continue;
      if (type !== 'rope') {
        for (const other of parts) {
          if (!option.targets.has(other.id)) continue;
          const [from, to] = accepts(type, part, other, fixed) ? [part, other] : [other, part];
          if (links.some(l => l.type === type && l.toId === to.id && (type !== 'wire' || l.fromId === from.id))) {
            option.targets.delete(other.id);
          }
        }
      }
      if (!option.targets.size) continue;
      const port = lead ? connectorPoint(part, type, links) : getLinkPortPos(part, type, side);
      starts.push({ part, side, port, remove: false, option });
    }
  }
  return { kind: 'linkStart' as const, type, starts, fixed };
}

// Canvas rings, touch targets and the phone's list must agree on each free
// seesaw end and on which roller a conveyor will use after connecting.
export function linkTargets(draft: LinkDraft, source: PartInstance, parts: Iterable<PartInstance>, links: PartLink[]) {
  const targets: LinkTarget[] = [];
  for (const piece of parts) {
    if (!draft.validTargetIds.has(piece.id)) continue;
    const part = draft.type === 'belt' && piece.type === 'conveyor' ? { ...piece, flipped: source.flipped } : piece;
    const sides: (Side | undefined)[] = part.type === 'seesaw' ? [-1, 1] : [undefined];
    for (const side of sides) {
      if (side && draft.fixed.some(link => occupies(link, part, side))) continue;
      const port = draft.type === 'wire' || draft.type === 'power' ? connectorPoint(part, draft.type, links)
        : getLinkPortPos(part, draft.type, side);
      targets.push({ part, side, port,
        remove: !!connectionToRemove(links, draft, part.id, side) });
    }
  }
  return targets;
}

export function toggleLink(parts: PartInstance[], links: PartLink[], fixed: PartLink[], link: PartLink) {
  if (link.type === 'rope') return tieRope(parts, links, fixed, link);
  const a = parts.find(p => p.id === link.fromId), b = parts.find(p => p.id === link.toId);
  if (!a || !b) return links;
  if (!accepts(link.type, a, b, fixed)) {
    if (!accepts(link.type, b, a, fixed)) return links;
    link = { ...link, fromId: b.id, toId: a.id };
  }
  const same = connectionToRemove(links, link, link.toId);
  if (same) return disconnect(links, fixed, same.id);
  // Only signal wires allow several sources on the same input.
  const retained = link.type === 'wire' ? links : links.filter(l => l.type !== link.type || l.toId !== link.toId);
  return [...retained, link];
}

export function tieRope(parts: PartInstance[], links: PartLink[], fixed: PartLink[], link: PartLink) {
  const rope = resolveRope(new Map(parts.map(p => [p.id, p])), link);
  if (!rope) return links;
  const { a, b, route } = rope;
  const aSide = link.fromSide ?? 1, bSide = link.toSide ?? 1;
  const forward = accepts('rope', a, b, fixed, aSide, bSide);
  if (!forward && !accepts('rope', b, a, fixed, bSide, aSide)) return links;
  const same = connectionToRemove(links, link, b.id, link.toSide);
  if (same) return disconnect(links, fixed, same.id);
  const retained = links.filter(l => !occupies(l, a, aSide) && !occupies(l, b, bSide));
  // The pulling bucket is always the source, even when starting at the bulb.
  const tied: PartLink = forward ? { ...link, viaIds: route } :
    { id: link.id, type: 'rope', fromId: b.id, toId: a.id, viaIds: route.reverse() };
  return [...retained, tied];
}

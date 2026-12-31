import { LinkType, PartInstance, PartLink } from '../types/game';
import { acceptsWire, isPullTarget, isSupply, isStrikeOnlyBell, PART_CATALOG } from './partCatalog';

export type Side = -1 | 1;
export const routeIds = (link: PartLink) => link.viaIds?.slice() ?? (link.viaId ? [link.viaId] : []);
export const touches = (link: PartLink, id: string) =>
  link.fromId === id || link.toId === id || routeIds(link).includes(id);

export function hasRopeKnot(part: PartInstance) {
  return !!PART_CATALOG[part.type]?.ropeNode;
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

export function getValidLinkInfo(
  from: PartInstance, parts: PartInstance[], fixedLinks: PartLink[] = [],
  fromSide?: Side, wire = false
): { type: LinkType; targets: Set<string> } | null {
  const spec = PART_CATALOG[from.type];
  const anchor = from.type === 'pulley' || from.type === 'eye_hook';
  if (!wire && (anchor || ['bucket', 'balloon', 'seesaw'].includes(from.type))) {
    const free = (p: PartInstance, side?: Side) => !fixedLinks.some(l => occupies(l, p, side));
    const available = (p: PartInstance) => p.type === 'seesaw' ? free(p, -1) || free(p, 1) : free(p);
    if (from.type !== 'pulley' && !(fromSide ? free(from, fromSide) : available(from))) {
      return from.type === 'balloon' ? getValidLinkInfo(from, parts, fixedLinks, undefined, true) : null;
    }
    const targets = parts.filter(p => {
      if (p.id === from.id) return false;
      if (isPullTarget(p.type)) {
        return from.type === 'bucket' && !isStrikeOnlyBell(p) && !fixedLinks.some(l => l.toId === p.id);
      }
      if (p.type === 'eye_hook') return !anchor && free(p);
      return p.type !== 'pulley' && hasRopeKnot(p) && available(p);
    });
    return { type: 'rope', targets: new Set(targets.map(p => p.id)) };
  }
  // Factory connections occupy their inputs. Player connections can be replaced.
  if (isSupply(from.type)) {
    const targets = parts.filter(p => ['motor', 'fan', 'magnet', 'laser'].includes(p.type) &&
      !fixedLinks.some(l => l.type === 'power' && l.toId === p.id));
    return { type: 'power', targets: new Set(targets.map(p => p.id)) };
  }
  const allParts = parts.filter(p => !fixedLinks.some(link => link.type !== 'power' && link.toId === p.id));
  if (spec.beltSource) {
    const targets = new Set(
      allParts.filter(p => PART_CATALOG[p.type].beltTarget && !(from.type === 'gear' && p.type === 'gear'))
        .map(p => p.id)
    );
    return { type: 'belt', targets };
  }
  if (spec.wireSource) {
    const targets = new Set(
      allParts.filter(p => p.id !== from.id && acceptsWire(p))
        .map(p => p.id)
    );
    return { type: 'wire', targets };
  }
  return null;
}

export function tieRope(parts: PartInstance[], links: PartLink[], fixed: PartLink[], link: PartLink) {
  const byId = new Map(parts.map(p => [p.id, p]));
  const rope = resolveRope(byId, link);
  if (!rope) return links;
  const { a, b, route } = rope;
  const conflicts = (l: PartLink) =>
    (a.type !== 'pulley' && occupies(l, a, link.fromSide)) || occupies(l, b, link.toSide);
  if (fixed.some(conflicts)) return links;
  const same = links.find(l => l.type === 'rope' && occupies(l, a, link.fromSide) && occupies(l, b, link.toSide));
  if (same) {
    const old = routeIds(same);
    if (same.fromId !== link.fromId) old.reverse();
    if (!route.length || (route.length === old.length && route.every((id, i) => old[i] === id))) {
      return links.filter(l => l !== same);
    }
  }
  // A player can also rig the suspension first, then extend that rope from the bucket.
  if (!route.length && a.type === 'bucket' && isPullTarget(b.type)) {
    const hanger = links.find(l => l.type === 'rope' && l.toId === a.id && byId.get(l.fromId)?.type === 'pulley');
    if (hanger) route.push(...routeIds(hanger).reverse(), hanger.fromId);
  }
  return [...links.filter(l => !conflicts(l)), { ...link, viaIds: route }];
}

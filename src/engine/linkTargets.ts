import { LinkType, PartInstance, PartLink } from '../types/game';
import { getLinkPortPos } from './geometry';
import { isPullTarget, isSupply, isStrikeOnlyBell, PART_CATALOG } from './partCatalog';

export type Side = -1 | 1;
export const routeIds = (link: PartLink) => link.viaIds?.slice() ?? (link.viaId ? [link.viaId] : []);
export const touches = (link: PartLink, id: string) =>
  link.fromId === id || link.toId === id || routeIds(link).includes(id);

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
      return p.type !== 'pulley' && PART_CATALOG[p.type].ropeNode && available(p);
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
      allParts.filter(p => p.id !== from.id && PART_CATALOG[p.type].wireTarget && !isStrikeOnlyBell(p))
        .map(p => p.id)
    );
    return { type: 'wire', targets };
  }
  return null;
}

export function tieRope(parts: PartInstance[], links: PartLink[], fixed: PartLink[], link: PartLink) {
  const a = parts.find(p => p.id === link.fromId);
  const b = parts.find(p => p.id === link.toId);
  if (!a || !b || a === b) return links;
  const conflicts = (l: PartLink) =>
    (a.type !== 'pulley' && occupies(l, a, link.fromSide)) || occupies(l, b, link.toSide);
  if (fixed.some(conflicts)) return links;
  const route = routeIds(link);
  const same = links.find(l => l.type === 'rope' && occupies(l, a, link.fromSide) && occupies(l, b, link.toSide));
  if (same) {
    const old = routeIds(same);
    if (same.fromId !== link.fromId) old.reverse();
    if (!route.length || (route.length === old.length && route.every((id, i) => old[i] === id))) {
      return links.filter(l => l !== same);
    }
  }
  // Preserve the original two-click bucket shortcut and an existing hanger.
  if (!route.length && isPullTarget(b.type)) {
    const start = getLinkPortPos(a, 'rope'), end = getLinkPortPos(b, 'rope');
    const cost = (p: PartInstance) => Math.hypot(p.x - start.x, p.y - start.y) + Math.hypot(p.x - end.x, p.y - end.y);
    const wheels = parts.filter(p => p.type === 'pulley');
    const hanger = wheels.find(p => links.some(l => l.type === 'rope' && l.fromId === p.id && l.toId === a.id));
    const wheel = hanger ?? wheels.sort((x, y) => cost(x) - cost(y))[0];
    if (wheel) route.push(wheel.id);
  }
  return [...links.filter(l => !conflicts(l)), { ...link, viaIds: route }];
}

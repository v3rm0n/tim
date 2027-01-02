import { draftKey } from '../gameStorage';
import type { LevelDefinition, PartProps } from '../types/game';
import { initialBuild, type Build } from './buildHistory';
import { hasAdjustableLength, minPartLength } from './geometry';
import { toggleLink } from './linkTargets';
import { trayKey } from './inventory';
import { buildFileData, readBuildData } from './sandboxFile';

function layoutKey(level?: LevelDefinition) {
  // Shared puzzles already have the complete compressed layout in their key.
  if (level?.act === 'custom') return null;
  return level ? JSON.stringify([level.slug, level.act, level.parts, level.links, level.inventory]) : null;
}

function sameProps(a: PartProps = {}, b: PartProps = {}) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)] as (keyof PartProps)[]);
  return [...keys].every(key => a[key] === b[key]);
}

export function restoreBuildDraft(level?: LevelDefinition) {
  const history = initialBuild(level);
  try {
    const raw = localStorage.getItem(draftKey(level));
    if (!raw) return history;
    const saved = JSON.parse(raw);
    if (saved.layout !== layoutKey(level)) return history;
    const { parts, links, removedLinks } = readBuildData(saved, level?.parts, level?.links);
    if (!level) return { ...history, present: { parts, links, inventory: [] } };

    const inventory = level.inventory.map(item => ({ ...item }));
    for (const part of parts) {
      const item = inventory.find(entry => trayKey(entry) === trayKey(part));
      if (!item || item.count === 0 || part.locked) return history;
      const adjustable = (part.type === 'fuse' || level.act === 'bonus' || level.act === 'custom') && hasAdjustableLength(part.type);
      const width = part.props?.width;
      if (adjustable && width !== undefined && width < minPartLength(part.type)) return history;
      const allowed = adjustable ? { ...item.props, width } : item.props;
      if (!sameProps(part.props, allowed)) return history;
      item.count--;
    }

    if (removedLinks) return history;
    const board = [...level.parts, ...parts];
    let restoredLinks = level.links;
    for (const link of links) {
      const next = toggleLink(board, restoredLinks, level.links, link);
      if (next.length !== restoredLinks.length + 1) return history;
      restoredLinks = next;
    }
    return { ...history, present: { parts: board, links: restoredLinks, inventory } };
  } catch {
    return history;
  }
}

export function saveBuildDraft(level: LevelDefinition | undefined, build: Build) {
  try {
    const key = draftKey(level);
    const fixedParts = new Set(level?.parts.map(part => part.id));
    const fixedLinks = new Set(level?.links.map(link => link.id));
    const parts = build.parts.filter(part => !fixedParts.has(part.id));
    const links = build.links.filter(link => !fixedLinks.has(link.id));
    if (parts.length || links.length) {
      localStorage.setItem(key, JSON.stringify({ ...buildFileData(parts, links), layout: layoutKey(level) }));
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // The open build still works if browser storage is disabled or full.
  }
}

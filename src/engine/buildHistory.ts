import type { InventoryItem, LevelDefinition, PartInstance, PartLink } from '../types/game';

// Keep the build separate from the running simulation. Unchanged parts and
// links are shared between snapshots, including the fixed campaign scenery.
export interface Build {
  parts: PartInstance[];
  links: PartLink[];
  inventory: InventoryItem[];
}

interface History {
  past: Build[];
  present: Build;
  future: Build[];
  draft?: Build;
}

export type BuildAction =
  | { type: 'preview' | 'edit'; change: (board: Build) => Partial<Build> }
  | { type: 'commit' | 'cancel' | 'undo' | 'redo' };

export function initialBuild(level?: LevelDefinition): History {
  const present = {
    parts: level?.parts ?? [],
    links: level?.links ?? [],
    inventory: level?.inventory ?? [],
  };
  return { past: [], present, future: [] };
}

export function buildReducer(history: History, action: BuildAction): History {
  const { past, present, future, draft } = history;
  switch (action.type) {
    case 'undo':
      if (draft || !past.length) return history;
      return { past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future] };
    case 'redo':
      if (draft || !future.length) return history;
      return { past: [...past, present], present: future[0], future: future.slice(1) };
    case 'cancel':
      return draft ? { past, present, future } : history;
    case 'preview': {
      const board = draft ?? present;
      return { ...history, draft: { ...board, ...action.change(board) } };
    }
  }

  // Every intermediate position of a drag or length adjustment is one edit.
  const board = draft ?? present;
  const next = action.type === 'edit' ? { ...board, ...action.change(board) } : board;
  if (next.links === present.links && next.inventory === present.inventory &&
    next.parts.length === present.parts.length && next.parts.every((part, i) => part === present.parts[i])) {
    return draft ? { past, present, future } : history;
  }
  return { past: [...past.slice(-99), present], present: next, future: [] };
}

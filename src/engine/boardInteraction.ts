import type { LinkType, PartLink, PartProps, PartType, Point } from '../types/game';
import type { LinkStart, Side } from './linkTargets';

export interface LinkDraft {
  type: LinkType;
  fromId: string;
  cursorX: number;
  cursorY: number;
  hoverId?: string;
  validTargetIds: Set<string>;
  fromSide?: Side;
  viaIds: string[];
  fixed: PartLink[];
  fromTray?: boolean;
}

export type PartDrag = {
  partId: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  moved: boolean;
  finger?: Point;
  overlapPoint: Point | null;
} & (
  | { kind: 'rotate'; origAngle: number; grabAngle: number }
  | { kind: 'move'; offsetX: number; offsetY: number; fromInventory?: boolean }
);

export type BoardInteraction = { kind: 'idle' } | PartDrag |
  { kind: 'linkStart'; type: LinkType; starts: LinkStart[]; fixed: PartLink[] } |
  { kind: 'place'; type: PartType; props?: PartProps } |
  { kind: 'resize'; pointerId: number } | { kind: 'connect'; draft: LinkDraft };

export type InteractionAction =
  | { type: 'begin'; interaction: Exclude<BoardInteraction, { kind: 'idle' }> }
  | { type: 'finish' }
  | { type: 'aim'; point: Point; hoverId?: string }
  | { type: 'route'; pulleyId: string }
  | { type: 'drag'; pointerId: number; moved: boolean; finger?: Point; overlapPoint?: Point | null };

export const idleInteraction: BoardInteraction = { kind: 'idle' };

export function isPartDrag(interaction: BoardInteraction): interaction is PartDrag {
  return interaction.kind === 'move' || interaction.kind === 'rotate';
}

export function isPointerEditing(interaction: BoardInteraction) {
  return isPartDrag(interaction) || interaction.kind === 'resize';
}

export function interactionReducer(state: BoardInteraction, action: InteractionAction): BoardInteraction {
  switch (action.type) {
    case 'begin': return isPointerEditing(state) ? state : action.interaction;
    case 'finish': return idleInteraction;
    case 'aim':
      if (state.kind !== 'connect') return state;
      return { kind: 'connect', draft: { ...state.draft, cursorX: action.point.x, cursorY: action.point.y, hoverId: action.hoverId } };
    case 'route': {
      if (state.kind !== 'connect' || state.draft.type !== 'rope') return state;
      const { viaIds } = state.draft;
      const index = viaIds.indexOf(action.pulleyId);
      return { kind: 'connect', draft: { ...state.draft,
        viaIds: index === -1 ? [...viaIds, action.pulleyId] : viaIds.slice(0, index) } };
    }
    case 'drag':
      if (!isPartDrag(state) || state.pointerId !== action.pointerId) return state;
      return { ...state, moved: state.moved || action.moved,
        finger: action.finger ?? state.finger,
        overlapPoint: action.overlapPoint === undefined ? state.overlapPoint : action.overlapPoint };
  }
}

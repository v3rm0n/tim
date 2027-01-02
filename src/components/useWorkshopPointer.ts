import { useCallback, useEffect, useRef, useState, type Dispatch, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { BOARD_WIDTH, BOARD_HEIGHT, type LevelDefinition, type PartInstance, type PartLink,
  type PartProps, type TrayType, isLinkType, type LinkType, type Point } from '../types/game';
import { interactionReducer, idleInteraction, isPartDrag, isPointerEditing, type InteractionAction, type LinkDraft } from '../engine/boardInteraction';
import type { BuildAction } from '../engine/buildHistory';
import { connectorPoint, editFrame, pickConnector, pickLeadTarget, type Connector, type PortsFor } from '../engine/connectors';
import { trayKey } from '../engine/inventory';
import { PART_CATALOG, TRAY_CATALOG } from '../engine/partCatalog';
import { disconnect, getValidLinkInfo, linkOptions, occupies, remainingLinks, trayLinkStart, toggleLink, touches,
  type LinkOption, type LinkTarget, type Side } from '../engine/linkTargets';
import { clampToBoard, findOverlapPoint, getLinkPortPos, hitTestPart, needsClearance, partFits,
  snapAngle, snapToGrid } from '../engine/geometry';
import { pickLink } from '../renderer/linkGeometry';
import { linkTools } from './linkTools';
import { soundEngine } from '../audio/soundEngine';

export type WorkshopBuild = { parts: PartInstance[]; links: PartLink[] };
export type WorkshopView = WorkshopBuild & { committed: WorkshopBuild; portsFor: PortsFor };
export type WorkshopSelection = { partId: string | null; line: { link: PartLink; at: Point } | null; hover?: Connector };
type EditPart = (id: string, change: (part: PartInstance, board: PartInstance[]) => PartInstance, preview?: boolean) => void;

interface PointerOptions {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  buildRef: RefObject<WorkshopView>;
  runRef: RefObject<{ mode: 'build' | 'play'; connectionHints: boolean }>;
  linkPaths: RefObject<Map<string, Path2D>>;
  editPart: EditPart;
  dispatch: Dispatch<BuildAction>;
  level?: LevelDefinition;
  isSandbox: boolean;
  canResizeAll: boolean;
  phone: boolean;
  repaint: () => void;
  setToast: (message: string | null) => void;
  showToastMsg: (message: string) => void;
}

let uidCounter = 1;
function nextId(prefix = 'p'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function nearestRing(rings: LinkTarget[], pt: Point, radius: number) {
  let nearest: LinkTarget | undefined;
  for (const ring of rings) {
    const distance = Math.hypot(pt.x - ring.port.x, pt.y - ring.port.y);
    if (distance <= radius) {
      nearest = ring;
      radius = distance;
    }
  }
  return nearest;
}

function placeFromTray(piece: PartInstance, others: PartInstance[]): PartInstance {
  for (let i = 0; i < 15; i++) {
    const position = { ...piece, x: 400 + (i % 5) * 80, y: 300 + Math.floor(i / 5) * 80 };
    if (!findOverlapPoint(position, others)) return position;
  }
  return { ...piece, x: 560, y: 340 };
}

export function useWorkshopPointer({ canvasRef, buildRef, runRef, linkPaths, editPart, dispatch,
  level, isSandbox, canResizeAll, phone, repaint, setToast, showToastMsg }: PointerOptions) {
  const interactionRef = useRef(idleInteraction);
  const [interaction, setInteraction] = useState(idleInteraction);
  const selectionRef = useRef<WorkshopSelection>({ partId: null, line: null });
  const linkPress = useRef<{ pointerId: number; x: number; y: number; moved: boolean } | null>(null);
  const [selection, setSelection] = useState(selectionRef.current);

  const setSelectedId = useCallback((partId: string | null) => {
    if (selectionRef.current.partId === partId) return;
    selectionRef.current = { ...selectionRef.current, partId };
    setSelection(selectionRef.current);
  }, []);
  const setSelectedLine = useCallback((line: WorkshopSelection['line']) => {
    if (selectionRef.current.line === line) return;
    selectionRef.current = { ...selectionRef.current, line };
    setSelection(selectionRef.current);
  }, []);

  const interact = useCallback((action: InteractionAction) => {
    const next = interactionReducer(interactionRef.current, action);
    if (next === interactionRef.current) return;
    interactionRef.current = next;
    if (next.kind !== 'connect') linkPress.current = null;
    // The canvas reads pointer positions directly. JSX only needs changes
    // to the gesture, the selection and the chosen pulley route.
    if (action.type !== 'aim' && action.type !== 'drag') setInteraction(next);
  }, []);

  const cancelLink = useCallback(() => {
    const { kind } = interactionRef.current;
    if (kind === 'connect' || kind === 'linkStart' || kind === 'place') interact({ type: 'finish' });
    setSelectedLine(null);
    repaint();
  }, [interact, repaint, setSelectedLine]);

  const cancelInteraction = useCallback(() => {
    if (isPointerEditing(interactionRef.current)) dispatch({ type: 'cancel' });
    interact({ type: 'finish' });
    setSelectedId(null);
    setSelectedLine(null);
    repaint();
  }, [dispatch, interact, repaint, setSelectedId, setSelectedLine]);

  const beginResize = useCallback((pointerId: number) => {
    if (runRef.current.mode === 'build') interact({ type: 'begin', interaction: { kind: 'resize', pointerId } });
  }, [interact, runRef]);

  // Client pointer -> logical 1280x720 board coords
  const clientToBoard = useCallback((clientX: number, clientY: number): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: BOARD_WIDTH / 2, y: BOARD_HEIGHT / 2 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * BOARD_WIDTH,
      y: ((clientY - rect.top) / rect.height) * BOARD_HEIGHT,
    };
  }, [canvasRef]);

  const chooseLink = useCallback((type: LinkType, pointer?: ReactPointerEvent<HTMLElement>) => {
    const current = interactionRef.current;
    cancelInteraction();
    setToast(null);
    if ((current.kind === 'linkStart' && current.type === type) ||
      (current.kind === 'connect' && current.draft.fromTray && current.draft.type === type)) return;
    const { parts, links, portsFor } = buildRef.current;
    const start = trayLinkStart(type, parts, links, level?.links ?? [], portsFor);
    if (!start.starts.length) {
      showToastMsg(linkTools[type].unavailable);
      return;
    }
    soundEngine.playUiClick(540);
    interact({ type: 'begin', interaction: start });
    if (pointer) linkPress.current = { pointerId: pointer.pointerId, x: pointer.clientX, y: pointer.clientY, moved: phone };
  }, [cancelInteraction, setToast, buildRef, level, showToastMsg, interact, phone]);

  // Arming a phone tray item doesn't change inventory or create an undo step.
  const choosePart = useCallback((type: TrayType, props?: PartProps) => {
    if (runRef.current.mode !== 'build' || isPointerEditing(interactionRef.current)) return;
    if (isLinkType(type)) return chooseLink(type);
    const current = interactionRef.current;
    cancelInteraction();
    setToast(null);
    if (current.kind !== 'place' || trayKey(current) !== trayKey({ type, props })) {
      interact({ type: 'begin', interaction: { kind: 'place', type, props } });
    }
  }, [runRef, cancelInteraction, interact, setToast, chooseLink]);

  // A phone tray drag and a board tap on an armed part share placement checks.
  const handleStartSpawn = useCallback(
    (type: TrayType, props?: PartProps, pointer?: ReactPointerEvent<HTMLElement>) => {
      if (runRef.current.mode !== 'build' || isPointerEditing(interactionRef.current)) return;
      if (isLinkType(type)) return chooseLink(type, pointer);
      soundEngine.playUiClick(540);
      cancelLink();
      setToast(null);
      const { clientX, clientY } = pointer ?? { clientX: 0, clientY: 0 };
      const pos = clientToBoard(clientX, clientY);
      if (isSandbox && type === 'conveyor' && !props) props = { width: 200 };
      const clamped = clampToBoard({
        id: 'tmp',
        type,
        x: snapToGrid(pos.x),
        y: snapToGrid(pos.y),
        angle: 0,
        flipped: false,
        locked: false,
        props,
      }, canResizeAll);

      const newPart: PartInstance = {
        id: nextId(type.slice(0, 3)),
        type,
        x: clamped.x,
        y: clamped.y,
        angle: 0,
        flipped: false,
        locked: false,
        props: props ? { ...props } : undefined,
      };

      dispatch({
        type: pointer ? 'preview' : 'edit',
        change: ({ parts, inventory }) => {
          const item = inventory.find(entry => trayKey(entry) === trayKey(newPart) && entry.count > 0);
          if (!isSandbox && !item) return {};
          return {
            parts: [...parts, pointer ? newPart : placeFromTray(newPart, parts)],
            inventory: item ? inventory.map(i => i === item ? { ...i, count: i.count - 1 } : i) : inventory,
          };
        },
      });
      setSelectedId(newPart.id);
      if (!pointer) return;
      interact({ type: 'begin', interaction: {
        kind: 'move',
        partId: newPart.id,
        pointerId: pointer.pointerId,
        offsetX: 0,
        offsetY: 0,
        startClientX: clientX,
        startClientY: clientY,
        moved: false,
        fromInventory: true,
        overlapPoint: findOverlapPoint(newPart, buildRef.current.parts),
      } });
    },
    [clientToBoard, isSandbox, canResizeAll, cancelLink, buildRef, runRef, dispatch, interact, setSelectedId, setToast, chooseLink]
  );

  // Remove a player-placed part (returning it to campaign inventory)
  const handleDeleteSelected = useCallback(() => {
    const id = selectionRef.current.partId;
    if (!id || runRef.current.mode !== 'build') return;
    const part = buildRef.current.parts.find((p) => p.id === id);
    if (!part || part.locked) return;

    cancelLink();
    soundEngine.playUiClick(360);
    dispatch({ type: 'edit', change: ({ parts, links, inventory }) => ({
      parts: parts.filter(p => p.id !== id),
      links: links.filter(l => !touches(l, id)),
      inventory: inventory.map(i => trayKey(i) === trayKey(part) ? { ...i, count: i.count + 1 } : i),
    }) });
    setSelectedId(null);
  }, [cancelLink, runRef, buildRef, dispatch, setSelectedId]);

  const handleFlipSelected = useCallback(() => {
    const id = selectionRef.current.partId;
    if (!id || runRef.current.mode !== 'build') return;
    soundEngine.playUiClick(600);
    editPart(id, p => p.locked || !PART_CATALOG[p.type].flippable ? p : { ...p, flipped: !p.flipped });
  }, [editPart, runRef]);

  const handleStepRotateSelected = useCallback(
    (deltaDeg: number) => {
      const id = selectionRef.current.partId;
      if (!id || runRef.current.mode !== 'build') return;
      soundEngine.playUiClick(640);
      editPart(id, (p, board) => {
        if (p.locked || !PART_CATALOG[p.type].rotatable) return p;
        const rotated = { ...p, angle: p.angle + deltaDeg * Math.PI / 180 };
        if (needsClearance(p.type, canResizeAll) && !partFits(rotated, board)) return p;
        return rotated;
      });
    },
    [editPart, canResizeAll, runRef]
  );

  const startLink = useCallback((part: PartInstance, option: LinkOption, at: Point = part) => {
    const current = interactionRef.current;
    soundEngine.playUiClick(700);
    setToast(null);
    setSelectedLine(null);
    if (option.type === 'wire' || option.type === 'power') {
      const { links } = buildRef.current;
      at = connectorPoint(part, option.type, links);
    }
    interact({ type: 'begin', interaction: {
      kind: 'connect',
      draft: {
        type: option.type, fromId: part.id, fromSide: option.fromSide,
        viaIds: [], fixed: current.kind === 'linkStart' ? current.fixed : level?.links ?? [],
        fromTray: current.kind === 'linkStart',
        cursorX: at.x, cursorY: at.y, validTargetIds: option.targets,
      },
    } });
    repaint();
  }, [level, repaint, setToast, setSelectedLine, interact, buildRef]);

  const pickLinkStart = useCallback((pt: Point, touch: boolean) => {
    const current = interactionRef.current;
    if (current.kind !== 'linkStart') return;
    const scale = BOARD_WIDTH / (canvasRef.current?.getBoundingClientRect().width || BOARD_WIDTH);
    const radius = touch || phone ? 22 * scale : 0;
    if (current.type === 'wire' || current.type === 'power') {
      const { parts, links, portsFor } = buildRef.current;
      const valid = new Set(current.starts.map(start => start.part.id));
      const hit = pickLeadTarget(current.type, valid, parts, links, pt, Math.max(19, radius), portsFor);
      return current.starts.find(start => start.part === hit);
    }
    const ring = nearestRing(current.starts, pt, Math.max(16, radius));
    return ring ?? current.starts.find(({ part, side }) =>
      (!side || side === (pt.x < part.x ? -1 : 1)) && hitTestPart(pt.x, pt.y, part, 10));
  }, [canvasRef, phone, buildRef]);

  const removeLink = useCallback((link: PartLink) => {
    soundEngine.playUiClick(420);
    dispatch({ type: 'edit', change: ({ links }) => ({
      links: disconnect(links, level?.links ?? [], link.id),
    }) });
    cancelLink();
    setSelectedId(null);
  }, [level, cancelLink, dispatch, setSelectedId]);

  const completeLink = useCallback((target: PartInstance, toSide?: Side) => {
    const current = interactionRef.current;
    if (current.kind === 'linkStart') {
      const start = current.starts.find(s => s.part === target && s.side === toSide);
      if (start) startLink(target, start.option, start.port);
      return;
    }
    if (current.kind !== 'connect') return;
    const { draft } = current;
    if (!draft.validTargetIds.has(target.id) || (toSide && draft.fixed.some(l => occupies(l, target, toSide)))) return;
    const link: PartLink = {
      id: nextId('lnk'), type: draft.type, fromId: draft.fromId, toId: target.id,
      ...(draft.type === 'rope' && { fromSide: draft.fromSide, toSide, viaIds: draft.viaIds }),
    };
    const { parts, links } = buildRef.current;
    const next = toggleLink(parts, links, draft.fixed, link);
    if (level?.linkInventory?.[link.type] && next.length > links.length && !remainingLinks(level, links, link.type)) {
      cancelInteraction();
      showToastMsg(`All ${TRAY_CATALOG[link.type].name.toLowerCase()}s are in use. Disconnect one first.`);
      return;
    }
    soundEngine.playUiClick(740);
    dispatch({ type: 'edit', change: () => ({ links: next }) });
    cancelLink();
    if (phone) setSelectedId(null);
  }, [cancelLink, dispatch, phone, setSelectedId, buildRef, startLink, level, cancelInteraction, showToastMsg]);

  const leadTarget = useCallback((draft: LinkDraft, point: Point, touch: boolean) => {
    if (draft.type !== 'wire' && draft.type !== 'power') return;
    const { parts, links, portsFor } = buildRef.current;
    const scale = BOARD_WIDTH / (canvasRef.current?.getBoundingClientRect().width || BOARD_WIDTH);
    const radius = Math.max(19, phone || touch ? 22 * scale : 0);
    return pickLeadTarget(draft.type, draft.validTargetIds, parts, links, point, radius, portsFor);
  }, [buildRef, canvasRef, phone]);

  // Global pointer move & up listeners so dragging from tray or rotating works smoothly
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const pt = clientToBoard(e.clientX, e.clientY);

      const current = interactionRef.current;
      if (current.kind === 'connect') {
        if (!e.isPrimary || (phone && e.target !== canvasRef.current)) return;
        const press = linkPress.current;
        if (press) {
          if (e.pointerId !== press.pointerId) return;
          if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) return;
          press.moved = true;
        }
        const hoverId = leadTarget(current.draft, pt, e.pointerType === 'touch')?.id;
        interact({ type: 'aim', point: pt, hoverId });
        repaint();
        return;
      }

      const drag = isPartDrag(current) ? current : null;
      if (current.kind === 'idle' && runRef.current.mode === 'build' && e.pointerType === 'mouse') {
        const canvas = canvasRef.current;
        const { parts, links, portsFor } = buildRef.current;
        const hover = e.target === canvas ? pickConnector(parts, links, pt, 0, portsFor) : undefined;
        const previous = selectionRef.current.hover;
        if (previous?.part !== hover?.part || previous?.type !== hover?.type) {
          selectionRef.current = { ...selectionRef.current, hover };
          repaint();
        }
        if (canvas && e.target === canvas) {
          const ctx = canvas.getContext('2d');
          const line = !hover && ctx && pickLink(ctx, linkPaths.current, links, pt, 0);
          canvas.style.cursor = hover || (line && !level?.links.some(l => l.id === line.id)) ? 'pointer' : 'default';
        }
      }
      if (!drag || e.pointerId !== drag.pointerId) return;

      // A few pixels of touch jitter can span an entire grid step on a phone.
      const distance = Math.hypot(e.clientX - drag.startClientX, e.clientY - drag.startClientY);
      const moved = drag.moved || distance > (drag.kind === 'move' && drag.fromInventory ? 8 : 5);
      if (!moved && e.pointerType === 'touch') return;
      const progress = { type: 'drag' as const, pointerId: e.pointerId, moved,
        finger: e.pointerType === 'touch' ? pt : undefined };
      if (progress.finger) repaint();

      const part = buildRef.current.parts.find(p => p.id === drag.partId);
      if (!part) return;

      if (drag.kind === 'move') {
        const rawX = pt.x - drag.offsetX;
        const rawY = pt.y - drag.offsetY;
        const snappedX = e.shiftKey ? rawX : snapToGrid(rawX);
        const snappedY = e.shiftKey ? rawY : snapToGrid(rawY);

        const position = clampToBoard({ ...part, x: snappedX, y: snappedY }, canResizeAll);
        // Pointer release can precede React's next render. Check the drop immediately.
        interact({ ...progress, overlapPoint: findOverlapPoint({ ...part, ...position }, buildRef.current.parts) });
        editPart(drag.partId, p => p.x === position.x && p.y === position.y ? p : { ...p, ...position }, true);
      } else {
        interact(progress);
        // A left-hand dial starts at the boundary between +π and −π.
        const delta = Math.atan2(pt.y - part.y, pt.x - part.x) - drag.grabAngle;
        const rawAngle = drag.origAngle + Math.atan2(Math.sin(delta), Math.cos(delta));
        const finalAngle = e.shiftKey ? rawAngle : snapAngle(rawAngle, PART_CATALOG[part.type].snapDegrees);
        if (needsClearance(part.type, canResizeAll) && !partFits({ ...part, angle: finalAngle }, buildRef.current.parts)) return;
        editPart(drag.partId, p => p.angle === finalAngle ? p : { ...p, angle: finalAngle }, true);
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      const current = interactionRef.current;
      const press = linkPress.current;
      if ((current.kind === 'connect' || current.kind === 'linkStart') && press?.pointerId === event.pointerId) {
        linkPress.current = null;
        if (event.type === 'pointercancel') return cancelLink();
        // A tap arms the port for a second tap (or the phone list). A drag
        // ends on release and never moves the machine it started on.
        if (!press.moved && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 6) return;
        const pt = clientToBoard(event.clientX, event.clientY);
        if (current.kind === 'linkStart') {
          const start = pickLinkStart(pt, event.pointerType === 'touch');
          if (start) completeLink(start.part, start.side);
          else cancelLink();
          return;
        }
        const target = leadTarget(current.draft, pt, event.pointerType === 'touch');
        if (target) completeLink(target);
        else cancelLink();
        return;
      }
      // Let the browser handle its own range thumb, including dragging off the track.
      if (current.kind === 'resize' && event.pointerId === current.pointerId) {
        interact({ type: 'finish' });
        dispatch({ type: event.type === 'pointercancel' ? 'cancel' : 'commit' });
        return;
      }
      if (!isPartDrag(current) || event.pointerId !== current.pointerId) return;
      const drag = current;
      interact({ type: 'finish' });

      const spawned = drag.kind === 'move' && drag.fromInventory;
      const tapped = spawned && !drag.moved && !phone;
      // Discard a tray drag released outside the board. On zoomed phones the
      // visible playfield is smaller than the canvas.
      const canvas = canvasRef.current;
      const frame = spawned && !tapped && (phone ? canvas?.parentElement : canvas)?.getBoundingClientRect();
      const outside = frame && (event.clientX < frame.left || event.clientX > frame.right ||
        event.clientY < frame.top || event.clientY > frame.bottom);
      if (event.type === 'pointercancel' || outside || (!tapped && drag.overlapPoint)) {
        soundEngine.playUiClick(260);
        dispatch({ type: 'cancel' });
        if (spawned) setSelectedId(null);
        if (phone && drag.overlapPoint && !outside && event.type === 'pointerup') {
          const part = buildRef.current.parts.find(p => p.id === drag.partId);
          if (spawned && part) choosePart(part.type, part.props);
          showToastMsg('Parts overlap. Choose a clear spot.');
        }
      } else if (tapped) {
        soundEngine.playUiClick(560);
        editPart(drag.partId, placeFromTray);
      } else {
        dispatch({ type: 'commit' });
        soundEngine.playUiClick(490);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [clientToBoard, editPart, canResizeAll, level, repaint, runRef, buildRef, canvasRef, linkPaths, dispatch,
    interact, setSelectedId, phone, choosePart, showToastMsg, leadTarget, completeLink, cancelLink, pickLinkStart]);

  // Canvas pointer down: select, drag, rotate handle, or complete link
  const handleCanvasPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLCanvasElement>, rings: LinkTarget[], beginPan?: (e: ReactPointerEvent<HTMLCanvasElement>) => void) => {
      if (runRef.current.mode !== 'build' || !e.isPrimary || e.button !== 0 || isPointerEditing(interactionRef.current)) return;
      const current = interactionRef.current;
      if (current.kind === 'place') {
        handleStartSpawn(current.type, current.props, e);
        return;
      }
      const pt = clientToBoard(e.clientX, e.clientY);
      if (current.kind === 'linkStart') {
        const start = pickLinkStart(pt, e.pointerType === 'touch');
        if (start) completeLink(start.part, start.side);
        else if (beginPan) beginPan(e);
        else cancelLink();
        return;
      }

      // Prefer a precise hit in dense builds, then allow a fingertip margin on small screens.
      const touchPadding = e.pointerType === 'touch' ? 10 * BOARD_WIDTH / e.currentTarget.getBoundingClientRect().width : 0;
      const frontFirst = [...buildRef.current.parts].reverse();
      function pick(padding: number, targets?: Set<string>) {
        const at = (margin: number) => frontFirst.find(p => {
          if (targets && !targets.has(p.id)) return false;
          if (hitTestPart(pt.x, pt.y, p, margin)) return true;
          // The rope knot sits above the bucket's body.
          if (p.type !== 'bucket') return false;
          const knot = getLinkPortPos(p, 'rope');
          return Math.hypot(pt.x - knot.x, pt.y - knot.y) <= margin + 5;
        });
        return at(0) ?? at(padding) ?? (touchPadding > padding ? at(touchPadding) : undefined);
      }

      const draft = current.kind === 'connect' ? current.draft : null;
      if (draft) {
        if (draft.type === 'power' || draft.type === 'wire') {
          const target = leadTarget(draft, pt, e.pointerType === 'touch');
          if (target) completeLink(target);
          else if (beginPan) beginPan(e);
          else cancelLink();
          return;
        }
        const hit = draft.type === 'rope' ? pick(10) : undefined;
        if (hit?.type === 'pulley') {
          interact({ type: 'route', pulleyId: hit.id });
          soundEngine.playUiClick(650);
          repaint();
          return;
        }
        // The entire 44px phone ring is tappable. Overlapping rings resolve
        // to the nearest port, even when both belong to the same seesaw.
        if (rings.length) {
          const nearest = nearestRing(rings, pt, 22 * BOARD_WIDTH / e.currentTarget.getBoundingClientRect().width);
          if (nearest) return completeLink(nearest.part, nearest.side);
        }
        const target = pick(14, draft.validTargetIds);
        if (target) completeLink(target, target.type === 'seesaw' ? (pt.x < target.x ? -1 : 1) : undefined);
        else if (beginPan) beginPan(e);
        else cancelLink();
        return;
      }

      setSelectedLine(null);
      selectionRef.current = { ...selectionRef.current, hover: undefined };
      const { parts, links, portsFor } = buildRef.current;
      // Check rotate handle of currently selected part first
      if (selectionRef.current.partId) {
        const sel = parts.find((p) => p.id === selectionRef.current.partId);
        if (sel && !sel.locked && PART_CATALOG[sel.type].rotatable) {
          const { handle } = editFrame(sel, links, portsFor(sel));
          if (Math.hypot(pt.x - handle.x, pt.y - handle.y) <= Math.max(22, touchPadding)) {
            soundEngine.playUiClick(610);
            interact({ type: 'begin', interaction: {
              kind: 'rotate',
              pointerId: e.pointerId,
              startClientX: e.clientX,
              startClientY: e.clientY,
              moved: false,
              partId: sel.id,
              origAngle: sel.angle,
              grabAngle: Math.atan2(pt.y - sel.y, pt.x - sel.x),
              overlapPoint: null,
            } });
            return;
          }
        }
      }

      const fitting = pickConnector(parts, links, pt, touchPadding, portsFor);
      if (fitting) {
        const { part, type } = fitting;
        const option = getValidLinkInfo(part, parts, level?.links, undefined, type, portsFor);
        if (option) {
          setSelectedId(null);
          startLink(part, option);
          linkPress.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
        } else {
          setSelectedId(part.id);
          if (level?.links.some(l => l.type === type && l.toId === part.id)) showToastMsg('This connection is fixed.');
          else showToastMsg('No connection available.');
        }
        return;
      }
      const hit = pick(8);
      if (!hit) {
        const ctx = e.currentTarget.getContext('2d');
        const line = ctx && pickLink(ctx, linkPaths.current, buildRef.current.links, pt, touchPadding);
        if (!line && beginPan) return beginPan(e);
        setSelectedId(null);
        if (line) {
          if (level?.links.some(l => l.id === line.id)) showToastMsg('This connection is fixed.');
          else setSelectedLine({ link: line, at: pt });
        }
        return;
      }

      // Fixed campaign pieces need no move tool. Start immediately unless
      // the player must choose between different sockets on the same piece.
      if (hit.locked && !isSandbox) {
        const side = hit.type === 'seesaw' ? (pt.x < hit.x ? -1 : 1) : undefined;
        const options = linkOptions(hit, frontFirst, level?.links, side, portsFor);
        const hasWire = links.some(link => link.type === 'wire' && link.toId === hit.id);
        const showGuidance = hit.props?.requiresPower || (portsFor(hit).wire && PART_CATALOG[hit.type].wireSource) || hasWire;
        setSelectedId(options.length > 1 || showGuidance ? hit.id : null);
        if (options.length === 1) startLink(hit, options[0], pt);
        if (hit.type === 'pulley') {
          const lines = buildRef.current.links.filter(l => touches(l, hit.id) && !level?.links.some(f => f.id === l.id));
          if (lines.length === 1) setSelectedLine({ link: lines[0], at: pt });
          else if (runRef.current.connectionHints) showToastMsg('Start at a rope knot first.');
        }
        return;
      }

      soundEngine.playUiClick(520);
      setSelectedId(hit.id);
      if (hit.locked) return;
      interact({ type: 'begin', interaction: {
        kind: 'move',
        partId: hit.id,
        pointerId: e.pointerId,
        offsetX: pt.x - hit.x,
        offsetY: pt.y - hit.y,
        startClientX: e.clientX,
        startClientY: e.clientY,
        moved: false,
        overlapPoint: null,
      } });
    },
    [clientToBoard, isSandbox, level, cancelLink, startLink, showToastMsg, repaint, runRef, buildRef, linkPaths,
      completeLink, handleStartSpawn, interact, setSelectedId, setSelectedLine, leadTarget, pickLinkStart]
  );

  return { interaction, interactionRef, selection, selectionRef, setSelectedId, cancelInteraction,
    beginResize, cancelLink, choosePart, handleStartSpawn, handleCanvasPointerDown, handleDeleteSelected, completeLink,
    handleFlipSelected, handleStepRotateSelected, startLink, removeLink };
}

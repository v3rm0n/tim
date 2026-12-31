import React, { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  FlipHorizontal2,
  Trash2,
  Cable,
  RotateCw,
  RotateCcw,
  Link2Off,
  X,
  Lightbulb,
  Lock,
  Unlock,
  Smartphone,
} from 'lucide-react';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  GhostTrail,
  LevelDefinition,
  PartInstance,
  PartLink,
  PartProps,
  PartType,
  Point,
  RuntimePartState,
} from '../types/game';
import { disconnect, LinkOption, linkOptions, occupies, toggleLink, touches } from '../engine/linkTargets';
import { buildReducer, initialBuild } from '../engine/buildHistory';
import { PART_CATALOG } from '../engine/partCatalog';
import { readSandboxFile, writeSandboxFile } from '../engine/sandboxFile';
import {
  clampToBoard,
  partFits,
  hasAdjustableLength,
  needsClearance,
  findOverlapPoint,
  selectionFrame,
  getLinkPortPos,
  hitTestPart,
  snapAngle,
  snapToGrid,
} from '../engine/geometry';
import { resolveDrives, unconnectedPowerLoads } from '../engine/drives';
import { initialPartPower, wireResponse } from '../engine/wireControl';
import { computeLasers } from '../engine/laser';
import type { PhysicsSimulation } from '../engine/simulation';
import { Celebration, createCelebration } from '../renderer/celebration';
import { pickLink } from '../renderer/linkGeometry';
import { drawTouchLoupe } from '../renderer/touchLoupe';
import { renderScene, RenderSceneOptions } from '../renderer/sceneRenderer';
import { subscribeSpriteLoad } from '../renderer/spriteAtlas';
import { soundEngine } from '../audio/soundEngine';
import { SimSpeed, TopTransportBar } from './TopTransportBar';
import { PartLength } from './PartLength';
import { PartsTray } from './PartsTray';
import { SANDBOX_EXAMPLES } from '../levels/sandboxExamples';
import { levelNumber } from '../levels/campaignLevels';
import { PartThumbnail } from './PartThumbnail';
import { VictoryModal } from './VictoryModal';
import { BoardMessages } from './BoardMessages';

const sandboxTips = new Set<PartType>([
  'mouse', 'cat', 'fishbowl', 'mouse_hole', 'jack_box', 'bulb', 'solar_panel',
  'flashlight', 'magnifier', 'rocket', 'brick_wall', 'generator', 'candle', 'fuse',
  'windmill', 'gear', 'pulley', 'bucket', 'gerbil', 'scissors', 'balloon', 'seesaw',
  'eye_hook', 'trampoline', 'bellows', 'boxing_glove',
]);

const wireNotices = {
  on: 'Off until signalled.',
  off: 'The signal switches this device off. Look for red dashes on its wire.',
  light: 'Unlit until signalled.',
  relight: 'Starts lit. A new signal relights it.',
  open: 'Opens when signalled.',
  ring: 'Rings when signalled.',
  belt: 'The belt controls this conveyor.',
};

interface WorkshopBoardProps {
  level?: LevelDefinition;
  isSandbox: boolean;
  hasNextLevel?: boolean;
  onBack: () => void;
  onLevelComplete?: (levelId: number, partsUsed: number, elapsedSeconds: number) => void;
  onNextLevel?: () => void;
}

type PartDrag = {
  partId: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  moved: boolean;
  finger?: Point;
  overlapPoint: Point | null;
} & (
  | { kind: 'rotate'; origAngle: number; grabAngle: number }
  | {
    kind: 'move';
    offsetX: number;
    offsetY: number;
    fromInventory?: boolean;
  }
);

const AUTO_RESET_KEY = 'tim_auto_reset';
const AUTO_RESET_SECONDS = 15;

function loadAutoReset(): boolean {
  try {
    return localStorage.getItem(AUTO_RESET_KEY) === 'true';
  } catch {
    return false;
  }
}

let uidCounter = 1;
function nextId(prefix = 'p'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function placeFromTray(piece: PartInstance, others: PartInstance[]): PartInstance {
  for (let i = 0; i < 15; i++) {
    const position = { ...piece, x: 400 + (i % 5) * 80, y: 300 + Math.floor(i / 5) * 80 };
    if (!findOverlapPoint(position, others)) return position;
  }
  return { ...piece, x: 560, y: 340 };
}

function actionPosition(part: PartInstance, withLength: boolean) {
  const { halfWidth, halfHeight, side } = selectionFrame(part);
  const offset = halfHeight + (withLength ? 54 : 34);
  let x = part.x;
  let y = part.y - offset;
  if (y < (withLength ? 164 : 144)) {
    if (part.y + offset < 640) y = part.y + offset;
    else {
      // A long upright plank has no room above or below the selection.
      const direction = part.x < BOARD_WIDTH / 2 ? 1 : -1;
      x += direction * (halfWidth + 120 + (side === direction ? 46 : 0));
      y = part.y;
    }
  }
  return toolbarPosition(x, y);
}

function toolbarPosition(x: number, y: number) {
  return {
    left: `clamp(var(--action-inset, 115px), ${x / BOARD_WIDTH * 100}%, 100% - var(--action-inset, 115px))`,
    top: `${y / BOARD_HEIGHT * 100}%`,
  };
}

export const WorkshopBoard: React.FC<WorkshopBoardProps> = ({
  level,
  isSandbox,
  hasNextLevel = false,
  onBack,
  onLevelComplete,
  onNextLevel,
}) => {
  const [Simulation, setSimulation] = useState<typeof PhysicsSimulation>();
  const canResizeAll = isSandbox || level?.act === 'bonus';
  // App keys each workshop by level, so history belongs to this board only.
  const [history, dispatch] = useReducer(buildReducer, level, initialBuild);
  const { parts, links, inventory } = history.draft ?? history.present;
  const editPart = useCallback((id: string, change: (part: PartInstance, board: PartInstance[]) => PartInstance, preview = false) => {
    dispatch({
      type: preview ? 'preview' : 'edit',
      change: ({ parts }) => ({ parts: parts.map(p => p.id === id ? change(p, parts) : p) }),
    });
  }, []);

  const [mode, setMode] = useState<'build' | 'play'>('build');
  const [paused, setPaused] = useState(false);
  const [simSpeed, setSimSpeed] = useState<SimSpeed>(1);
  const [autoReset, setAutoReset] = useState(loadAutoReset);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedLine, setSelectedLine] = useState<{ link: PartLink; at: Point } | null>(null);
  const selectedLineRef = useRef(selectedLine);
  const linkPaths = useRef(new Map<string, Path2D>());
  const [showHint, setShowHint] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [progress, setProgress] = useState('');
  const [runFailure, setRunFailure] = useState<string | null>(null);
  const [workshopError, setWorkshopError] = useState<string | null>(null);

  const [wonInfo, setWonInfo] = useState<{ partsUsed: number; elapsed: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const repaintRef = useRef<(() => void) | null>(null);
  const repaint = useCallback(() => repaintRef.current?.(), []);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<PhysicsSimulation | null>(null);
  const ghostTrailsRef = useRef<GhostTrail[]>([]);
  const celebrationRef = useRef<Celebration | null>(null);
  const partsRef = useRef<PartInstance[]>(parts);
  const linksRef = useRef<PartLink[]>(links);
  const modeRef = useRef<'build' | 'play'>(mode);
  const pausedRef = useRef<boolean>(paused);
  const simSpeedRef = useRef<SimSpeed>(simSpeed);
  const autoResetRef = useRef(autoReset);
  const selectedIdRef = useRef<string | null>(selectedId);

  // Interactive pointer drag states stored in refs for 60fps zero-lag canvas rendering
  const dragStateRef = useRef<PartDrag | null>(null);

  const linkDraftRef = useRef<RenderSceneOptions['linkDraft']>(null);
  const lengthPointer = useRef<number | null>(null);
  const sandboxImport = useRef(0);
  const cancelSandboxImport = useCallback(() => { sandboxImport.current++; }, []);
  const [isDragging, setIsDragging] = useState(false);
  const [isLinking, setIsLinking] = useState(false);

  partsRef.current = parts;
  linksRef.current = links;
  modeRef.current = mode;
  pausedRef.current = paused;
  simSpeedRef.current = simSpeed;
  autoResetRef.current = autoReset;
  selectedIdRef.current = selectedId;
  selectedLineRef.current = selectedLine;

  useLayoutEffect(() => {
    repaint();
  }, [parts, links, mode, selectedId, selectedLine, isDragging, isLinking, repaint]);

  useEffect(() => {
    let active = true;
    import('../engine/simulation').then(async ({ PhysicsSimulation, initRapier }) => {
      await initRapier();
      if (active) setSimulation(() => PhysicsSimulation);
    }).catch(error => {
      if (!active) return;
      console.error('Could not load workshop physics', error);
      setWorkshopError('The physics engine could not load. Return to Levels and reopen the workshop.');
    });
    return () => {
      active = false;
      cancelSandboxImport();
      simRef.current?.destroy();
      simRef.current = null;
    };
  }, [cancelSandboxImport]);

  const cancelLink = useCallback(() => {
    linkDraftRef.current = null;
    setIsLinking(false);
    setSelectedLine(null);
    repaint();
  }, [repaint]);

  const stepHistory = useCallback((type: 'undo' | 'redo') => {
    if (modeRef.current !== 'build' || dragStateRef.current) return;
    cancelLink();
    setToast(null);
    setWorkshopError(null);
    setRunFailure(null);
    dispatch({ type });
  }, [cancelLink]);

  const showToastMsg = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  const stopRun = useCallback((keepTrails: boolean) => {
    const sim = simRef.current;
    simRef.current = null;
    celebrationRef.current = null;
    modeRef.current = 'build';
    setMode('build');
    setProgress('');
    setRunFailure(null);
    setPaused(false);
    setWonInfo(null);
    repaint();
    if (sim) {
      try {
        if (keepTrails) ghostTrailsRef.current = sim.getGhostTrails();
      } finally {
        sim.destroy();
      }
    }
  }, [repaint]);

  // Start simulation
  const handlePlay = useCallback(() => {
    if (!Simulation || dragStateRef.current || lengthPointer.current !== null) return;
    soundEngine.playUiClick(620);
    if (simRef.current) stopRun(false);
    celebrationRef.current = null;
    cancelLink();
    setSelectedId(null);
    setWonInfo(null);
    setWorkshopError(null);

    try {
      simRef.current = new Simulation(partsRef.current, linksRef.current, level?.objectives);
    } catch (error) {
      console.error('Could not start the contraption', error);
      setWorkshopError('The contraption could not start. Edit the build and try again.');
      return;
    }
    setProgress('');
    setRunFailure(null);
    setMode('play');
    setPaused(false);
  }, [Simulation, level, cancelLink, stopRun]);

  // Stop & Reset back to build mode (preserving last-run ghost trails!)
  const handleReset = useCallback(() => {
    soundEngine.playUiClick(440);
    setWorkshopError(null);
    stopRun(true);
  }, [stopRun]);

  function handleToggleAutoReset() {
    const enabled = !autoReset;
    setAutoReset(enabled);
    try {
      localStorage.setItem(AUTO_RESET_KEY, String(enabled));
    } catch {
      // The toggle still works for the open board when storage is unavailable.
    }
    showToastMsg(enabled
      ? `Auto reset on after ${AUTO_RESET_SECONDS} simulation seconds without a win.`
      : 'Auto reset off.');
  }

  const handleTogglePause = useCallback(() => {
    if (modeRef.current !== 'play') return;
    soundEngine.playUiClick(520);
    setPaused((p) => !p);
  }, []);

  const handleCycleSpeed = useCallback(() => {
    soundEngine.playUiClick(580);
    setSimSpeed((s) => (s === 1 ? 0.25 : s === 0.25 ? 2 : 1));
  }, []);

  // Client pointer -> logical 1280x720 board coords
  const clientToBoard = useCallback((clientX: number, clientY: number): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: BOARD_WIDTH / 2, y: BOARD_HEIGHT / 2 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * BOARD_WIDTH,
      y: ((clientY - rect.top) / rect.height) * BOARD_HEIGHT,
    };
  }, []);

  // Spawn from tray via drag OR simple click/tap (places cleanly in center if tapped without dragging)
  const handleStartSpawn = useCallback(
    (type: PartType, props?: PartProps, pointer?: React.PointerEvent<HTMLButtonElement>) => {
      if (modeRef.current !== 'build' || dragStateRef.current || lengthPointer.current !== null) return;
      soundEngine.playUiClick(540);
      cancelLink();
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
          const item = inventory.find(entry => entry.type === type && entry.count > 0);
          if (!isSandbox && !item) return {};
          return {
            parts: [...parts, pointer ? newPart : placeFromTray(newPart, parts)],
            inventory: item ? inventory.map(i => i === item ? { ...i, count: i.count - 1 } : i) : inventory,
          };
        },
      });
      setSelectedId(newPart.id);
      if (!pointer) return;
      setIsDragging(true);
      dragStateRef.current = {
        kind: 'move',
        partId: newPart.id,
        pointerId: pointer.pointerId,
        offsetX: 0,
        offsetY: 0,
        startClientX: clientX,
        startClientY: clientY,
        moved: false,
        fromInventory: true,
        overlapPoint: findOverlapPoint(newPart, partsRef.current),
      };
    },
    [clientToBoard, isSandbox, canResizeAll, cancelLink]
  );

  // Remove a player-placed part (returning it to campaign inventory)
  const handleDeleteSelected = useCallback(() => {
    const id = selectedIdRef.current;
    if (!id || modeRef.current !== 'build') return;
    const part = partsRef.current.find((p) => p.id === id);
    if (!part || part.locked) return;

    cancelLink();
    soundEngine.playUiClick(360);
    dispatch({ type: 'edit', change: ({ parts, links, inventory }) => ({
      parts: parts.filter(p => p.id !== id),
      links: links.filter(l => !touches(l, id)),
      inventory: inventory.map(i => i.type === part.type ? { ...i, count: i.count + 1 } : i),
    }) });
    setSelectedId(null);
  }, [cancelLink]);

  const handleFlipSelected = useCallback(() => {
    const id = selectedIdRef.current;
    if (!id || modeRef.current !== 'build') return;
    soundEngine.playUiClick(600);
    editPart(id, p => p.locked || !PART_CATALOG[p.type].flippable ? p : { ...p, flipped: !p.flipped });
  }, [editPart]);

  const handleStepRotateSelected = useCallback(
    (deltaDeg: number) => {
      const id = selectedIdRef.current;
      if (!id || modeRef.current !== 'build') return;
      soundEngine.playUiClick(640);
      editPart(id, (p, board) => {
        if (p.locked || !PART_CATALOG[p.type].rotatable) return p;
        const rotated = { ...p, angle: p.angle + deltaDeg * Math.PI / 180 };
        if (needsClearance(p.type, canResizeAll) && !partFits(rotated, board)) return p;
        return rotated;
      });
    },
    [editPart, canResizeAll]
  );

  const startLink = useCallback((part: PartInstance, option: LinkOption, at: Point = part) => {
    soundEngine.playUiClick(700);
    setToast(null);
    setSelectedLine(null);
    linkDraftRef.current = {
      type: option.type, fromId: part.id, fromSide: option.fromSide,
      viaIds: [], fixed: level?.links ?? [],
      cursorX: at.x, cursorY: at.y, validTargetIds: option.targets,
    };
    setIsLinking(true);
    repaint();
  }, [level, repaint]);

  const removeLink = useCallback((link: PartLink) => {
    soundEngine.playUiClick(420);
    dispatch({ type: 'edit', change: ({ links }) => ({
      links: disconnect(links, level?.links ?? [], link.id),
    }) });
    cancelLink();
    setSelectedId(null);
  }, [level, cancelLink]);

  // Global pointer move & up listeners so dragging from tray or rotating works smoothly
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const pt = clientToBoard(e.clientX, e.clientY);

      if (linkDraftRef.current) {
        linkDraftRef.current.cursorX = pt.x;
        linkDraftRef.current.cursorY = pt.y;
        repaint();
        return;
      }

      const drag = dragStateRef.current;
      if (!drag && modeRef.current === 'build' && e.pointerType === 'mouse' && e.target === canvasRef.current) {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          const line = pickLink(ctx, linkPaths.current, linksRef.current, pt, 0);
          canvas.style.cursor = line && !level?.links.some(l => l.id === line.id) ? 'pointer' : 'default';
        }
      }
      if (!drag || e.pointerId !== drag.pointerId) return;

      // A few pixels of touch jitter can span an entire grid step on a phone.
      if (!drag.moved) {
        const distance = Math.hypot(e.clientX - drag.startClientX, e.clientY - drag.startClientY);
        drag.moved = distance > (drag.kind === 'move' && drag.fromInventory ? 8 : 5);
        if (!drag.moved && e.pointerType === 'touch') return;
      }
      if (e.pointerType === 'touch') {
        drag.finger = pt;
        repaint();
      }

      const part = partsRef.current.find(p => p.id === drag.partId);
      if (!part) return;

      if (drag.kind === 'move') {
        const rawX = pt.x - drag.offsetX;
        const rawY = pt.y - drag.offsetY;
        const snappedX = e.shiftKey ? rawX : snapToGrid(rawX);
        const snappedY = e.shiftKey ? rawY : snapToGrid(rawY);

        const position = clampToBoard({ ...part, x: snappedX, y: snappedY }, canResizeAll);
        // Pointer release can precede React's next render. Check the drop immediately.
        drag.overlapPoint = findOverlapPoint({ ...part, ...position }, partsRef.current);
        editPart(drag.partId, p => p.x === position.x && p.y === position.y ? p : { ...p, ...position }, true);
      } else {
        // A left-hand dial starts at the boundary between +π and −π.
        const delta = Math.atan2(pt.y - part.y, pt.x - part.x) - drag.grabAngle;
        const rawAngle = drag.origAngle + Math.atan2(Math.sin(delta), Math.cos(delta));
        const finalAngle = e.shiftKey ? rawAngle : snapAngle(rawAngle, PART_CATALOG[part.type].snapDegrees);
        if (needsClearance(part.type, canResizeAll) && !partFits({ ...part, angle: finalAngle }, partsRef.current)) return;
        editPart(drag.partId, p => p.angle === finalAngle ? p : { ...p, angle: finalAngle }, true);
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      // Let the browser handle its own range thumb, including dragging off the track.
      if (event.pointerId === lengthPointer.current) {
        lengthPointer.current = null;
        dispatch({ type: event.type === 'pointercancel' ? 'cancel' : 'commit' });
        return;
      }
      const drag = dragStateRef.current;
      if (!drag || event.pointerId !== drag.pointerId) return;
      setIsDragging(false);
      dragStateRef.current = null;

      const tapped = drag.kind === 'move' && drag.fromInventory && !drag.moved;
      if (event.type === 'pointercancel' || (!tapped && drag.overlapPoint)) {
        soundEngine.playUiClick(260);
        dispatch({ type: 'cancel' });
        if (drag.kind === 'move' && drag.fromInventory) setSelectedId(null);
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
  }, [clientToBoard, editPart, canResizeAll, level, repaint]);

  // Canvas pointer down: select, drag, rotate handle, or complete link
  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (modeRef.current !== 'build' || !e.isPrimary || dragStateRef.current || lengthPointer.current !== null) return;
      const pt = clientToBoard(e.clientX, e.clientY);

      // Prefer a precise hit in dense builds, then allow a fingertip margin on small screens.
      const touchPadding = e.pointerType === 'touch' ? 10 * BOARD_WIDTH / e.currentTarget.getBoundingClientRect().width : 0;
      const frontFirst = [...partsRef.current].reverse();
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

      const draft = linkDraftRef.current;
      if (draft) {
        const hit = draft.type === 'rope' ? pick(10) : undefined;
        if (hit?.type === 'pulley') {
          const index = draft.viaIds.indexOf(hit.id);
          if (index >= 0) draft.viaIds.splice(index);
          else draft.viaIds.push(hit.id);
          soundEngine.playUiClick(650);
          repaint();
          return;
        }
        const target = pick(14, draft.validTargetIds);
        if (target) {
          const toSide = target.type === 'seesaw' ? (pt.x < target.x ? -1 : 1) : undefined;
          if (toSide && draft.fixed.some(l => occupies(l, target, toSide))) return;
          const link: PartLink = {
            id: nextId('lnk'), type: draft.type, fromId: draft.fromId, toId: target.id,
            ...(draft.type === 'rope' && { fromSide: draft.fromSide, toSide, viaIds: draft.viaIds }),
          };
          soundEngine.playUiClick(740);
          dispatch({ type: 'edit', change: ({ parts, links }) => ({
            links: toggleLink(parts, links, draft.fixed, link),
          }) });
        }
        cancelLink();
        return;
      }

      setSelectedLine(null);
      // Check rotate handle of currently selected part first
      if (selectedIdRef.current) {
        const sel = partsRef.current.find((p) => p.id === selectedIdRef.current);
        if (sel && !sel.locked && PART_CATALOG[sel.type].rotatable) {
          const { handle } = selectionFrame(sel);
          if (Math.hypot(pt.x - handle.x, pt.y - handle.y) <= Math.max(22, touchPadding)) {
            soundEngine.playUiClick(610);
            setIsDragging(true);
            dragStateRef.current = {
              kind: 'rotate',
              pointerId: e.pointerId,
              startClientX: e.clientX,
              startClientY: e.clientY,
              moved: false,
              partId: sel.id,
              origAngle: sel.angle,
              grabAngle: Math.atan2(pt.y - sel.y, pt.x - sel.x),
              overlapPoint: null,
            };
            return;
          }
        }
      }

      const hit = pick(8);
      if (!hit) {
        setSelectedId(null);
        const ctx = e.currentTarget.getContext('2d');
        const line = ctx && pickLink(ctx, linkPaths.current, linksRef.current, pt, touchPadding);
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
        const options = linkOptions(hit, frontFirst, level?.links, side);
        const hasWire = linksRef.current.some(link => link.type === 'wire' && link.toId === hit.id);
        const showGuidance = hit.props?.requiresPower || PART_CATALOG[hit.type].wireSource || hasWire;
        setSelectedId(options.length > 1 || showGuidance ? hit.id : null);
        if (options.length === 1) startLink(hit, options[0], pt);
        if (hit.type === 'pulley') {
          const lines = linksRef.current.filter(l => touches(l, hit.id) && !level?.links.some(f => f.id === l.id));
          if (lines.length === 1) setSelectedLine({ link: lines[0], at: pt });
          else showToastMsg('Start at a rope knot first.');
        }
        return;
      }

      soundEngine.playUiClick(520);
      setSelectedId(hit.id);
      if (hit.locked) return;
      setIsDragging(true);
      dragStateRef.current = {
        kind: 'move',
        partId: hit.id,
        pointerId: e.pointerId,
        offsetX: pt.x - hit.x,
        offsetY: pt.y - hit.y,
        startClientX: e.clientX,
        startClientY: e.clientY,
        moved: false,
        overlapPoint: null,
      };
    },
    [clientToBoard, isSandbox, level, cancelLink, startLink, showToastMsg, repaint]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target instanceof HTMLInputElement && e.target.type !== 'range') ||
        e.target instanceof HTMLTextAreaElement) return;
      if (wonInfo) {
        // Leave Enter and Space to the focused completion button.
        if (e.key === 'Escape' || e.key.toLowerCase() === 'r') handleReset();
        return;
      }
      if (dragStateRef.current || lengthPointer.current !== null) return;
      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase();
        if (key === 'z' || key === 'y') {
          e.preventDefault();
          stepHistory(key === 'y' || e.shiftKey ? 'redo' : 'undo');
        }
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (modeRef.current === 'build') handlePlay();
        else handleTogglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        if (modeRef.current === 'play') handleReset();
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        if (selectedLine) {
          e.preventDefault();
          removeLink(selectedLine.link);
        } else if (linkDraftRef.current) cancelLink();
        else handleDeleteSelected();
      } else if (e.key === 'q' || e.key === 'Q') {
        handleStepRotateSelected(-15);
      } else if (e.key === 'e' || e.key === 'E') {
        handleStepRotateSelected(15);
      } else if (e.key === 'f' || e.key === 'F') {
        handleFlipSelected();
      } else if (e.key === 'Escape') {
        cancelLink();
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    wonInfo,
    stepHistory,
    handlePlay,
    handleTogglePause,
    handleReset,
    handleDeleteSelected,
    selectedLine, removeLink, cancelLink,
    handleStepRotateSelected,
    handleFlipSelected,
  ]);

  // Build repaints are scheduled by edits. Play keeps a fixed-timestep clock.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId: number | null = null;
    let lastTs: number | undefined;
    let accumulator = 0;
    let popupTimer: number | undefined;
    let frameFailed = false;
    let viewWidth = 0;
    let targetW = BOARD_WIDTH;
    let targetH = BOARD_HEIGHT;

    const renderFrame = (now: number) => {
      const frameDt = Math.min(0.05, (now - (lastTs ?? now)) / 1000);
      lastTs = now;

      // Step physics in play mode
      const activeSim = simRef.current;
      if (modeRef.current === 'play' && activeSim && !pausedRef.current) {
        accumulator += frameDt * simSpeedRef.current;
        const fixedDt = 1 / 60;
        let steps = 0;
        while (accumulator >= fixedDt && steps < 4) {
          activeSim.step(fixedDt);
          accumulator -= fixedDt;
          steps++;
        }

        if (activeSim.objectives) {
          setProgress(activeSim.objectives.status);
          const failure = activeSim.objectives.failure;
          setRunFailure(failure ? `${failure} Tap the board to try again.` : null);
        }

        // Drain audio & VFX events
        for (const ev of activeSim.drainSounds()) {
          soundEngine.playSimEvent(ev);
          if (ev.type === 'goal_win') {
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            celebrationRef.current = createCelebration(ev, reduced);
            if (level) {
              const partsUsed = Math.max(0, partsRef.current.length - level.parts.length);
              const elapsed = activeSim.getWinTime();
              onLevelComplete?.(level.id, partsUsed, elapsed);
              // Let the confetti open first. A reset during the burst cancels this result.
              popupTimer = window.setTimeout(() => {
                if (simRef.current === activeSim) setWonInfo({ partsUsed, elapsed });
              }, 520);
            }
          }
        }
        if (level && autoResetRef.current && !activeSim.isWon() && activeSim.getElapsedSeconds() >= AUTO_RESET_SECONDS) {
          accumulator = 0;
          handleReset();
          setRunFailure(`Goal missed after ${AUTO_RESET_SECONDS} simulation seconds. Back to Build.`);
        }
      }

      const burst = celebrationRef.current;
      if (burst) {
        burst.age += frameDt;
        if (burst.age >= burst.duration) celebrationRef.current = null;
      }

      const sim = simRef.current;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(canvas.width / BOARD_WIDTH, canvas.height / BOARD_HEIGHT);

        let renderParts: RuntimePartState[];
        let lasers;

        if (modeRef.current === 'play' && sim) {
          renderParts = sim.getStates();
          lasers = sim.getLaserSegments();
        } else {
          renderParts = partsRef.current.map((p) => {
          const wired = linksRef.current.some(link => link.type === 'wire' && link.toId === p.id);
          const beltDriven = linksRef.current.some(link => link.type === 'belt' && link.toId === p.id);
          const powered = initialPartPower(p, wired, beltDriven);
          const response = wired ? wireResponse(p, linksRef.current) : undefined;
            return {
              ...p,
              powered,
            awaitingSignal: response === 'on' || response === 'light',
              triggered: false,
              animProgress: 0,
              spinAngle: 0,
              beamAngle: 0,
            };
          });
          resolveDrives(renderParts, linksRef.current, 0);
          lasers = computeLasers(renderParts, true, linksRef.current).segments;
        }

        renderScene(ctx, {
          parts: renderParts,
          objectives: level?.objectives,
          links: linksRef.current,
          ropes: sim?.getRopes(),
          lasers,
          ghostTrails: ghostTrailsRef.current,
          celebration: celebrationRef.current,
          mode: modeRef.current,
          selectedId: selectedIdRef.current,
          selectedLinkId: selectedLineRef.current?.link.id,
          linkPaths: linkPaths.current,
          draggingId: dragStateRef.current?.kind === 'move' ? dragStateRef.current.partId : null,
          rotating: dragStateRef.current?.kind === 'rotate',
          overlapPoint: dragStateRef.current?.overlapPoint ?? null,
          linkDraft: linkDraftRef.current,
          timeSec: sim?.getElapsedSeconds() ?? 0,
        });

        const drag = dragStateRef.current;
        if (drag?.finger && viewWidth > 0 && viewWidth <= 850) {
          drawTouchLoupe(ctx, viewWidth, drag.finger, !!drag.overlapPoint);
        }
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      rafId = null;
      try {
        renderFrame(now);
        frameFailed = false;
      } catch (error) {
        // A renderer can throw after saving canvas state. Reset the entire
        // context so the next frame starts with a clean transform and clip.
        const { width } = canvas;
        canvas.width = width;
        if (!frameFailed || simRef.current) {
          console.error('Workshop frame failed', error);
          const wasPlaying = modeRef.current === 'play';
          window.clearTimeout(popupTimer);
          accumulator = 0;
          try {
            stopRun(false);
          } catch (cleanupError) {
            console.error('Could not release the simulation', cleanupError);
          }
          dragStateRef.current = null;
          lengthPointer.current = null;
          setIsDragging(false);
          dispatch({ type: 'cancel' });
          cancelLink();
          setSelectedId(null);
          setWorkshopError(wasPlaying
            ? 'The run stopped unexpectedly. Your build is ready to edit.'
            : 'The board could not draw. Try Undo or return to Levels.');
          schedule();
        }
        frameFailed = true;
      } finally {
        if (modeRef.current === 'play' || celebrationRef.current) schedule();
        else {
          lastTs = undefined;
          accumulator = 0;
        }
      }
    };

    function schedule() {
      if (rafId === null) rafId = requestAnimationFrame(tick);
    }

    function updateSize({ width, height }: Pick<DOMRectReadOnly, 'width' | 'height'>) {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      viewWidth = width;
      targetW = Math.max(BOARD_WIDTH, Math.round(width * dpr));
      targetH = Math.max(BOARD_HEIGHT, Math.round(height * dpr));
      schedule();
    }

    const measure = () => updateSize(canvas.getBoundingClientRect());
    const resize = new ResizeObserver(([entry]) => updateSize(entry.contentRect));
    resize.observe(canvas);
    window.addEventListener('resize', measure);
    const unsubscribeSprites = subscribeSpriteLoad(schedule);
    repaintRef.current = schedule;
    measure();

    return () => {
      repaintRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.clearTimeout(popupTimer);
      resize.disconnect();
      window.removeEventListener('resize', measure);
      unsubscribeSprites();
    };
  }, [level, onLevelComplete, handleReset, stopRun, cancelLink]);

  // Sandbox JSON Save / Load / Clear
  const handleSaveSandbox = useCallback(() => {
    const payload = writeSandboxFile(partsRef.current, linksRef.current);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'the-indirect-method.json';
    a.click();
    URL.revokeObjectURL(url);
    showToastMsg('Saved contraption JSON!');
  }, [showToastMsg]);

  const handleLoadSandbox = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const request = ++sandboxImport.current;
      const text = await file.text().catch(() => null);
      if (request !== sandboxImport.current) return;
      if (text === null) {
        showToastMsg('Could not open the contraption file.');
        return;
      }
      if (dragStateRef.current || lengthPointer.current !== null) {
        showToastMsg('Finish editing the part before importing a contraption.');
        return;
      }
      try {
        const { parts, links, removedLinks } = readSandboxFile(text);
        setSelectedId(null);
        cancelLink();
        if (modeRef.current === 'play') handleReset();
        dispatch({ type: 'edit', change: () => ({ parts, links }) });
        setWorkshopError(null);
        ghostTrailsRef.current = [];
        if (removedLinks) {
          showToastMsg(`Loaded contraption. Removed ${removedLinks} unsupported ${removedLinks === 1 ? 'connection' : 'connections'}.`);
        } else {
          showToastMsg('Loaded contraption!');
        }
      } catch (error) {
        showToastMsg(error instanceof Error ? error.message : 'Could not load the contraption.');
      }
    };
    input.click();
  }, [handleReset, showToastMsg, cancelLink]);

  const handleClearSandbox = useCallback(() => {
    cancelSandboxImport();
    handleReset();
    dispatch({ type: 'edit', change: ({ parts, links }) => parts.length || links.length ? { parts: [], links: [] } : {} });
    ghostTrailsRef.current = [];
    setSelectedId(null);
    cancelLink();
    setToast(null);
  }, [handleReset, cancelLink, cancelSandboxImport]);

  // Compute floating contextual action pill above selected part (Pass 2B!)
  const selectedPart = useMemo(
    () => (mode === 'build' && selectedId ? parts.find((p) => p.id === selectedId) ?? null : null),
    [mode, selectedId, parts]
  );

  const options = useMemo(
    () => selectedPart ? linkOptions(selectedPart, parts, level?.links) : [],
    [selectedPart, parts, level]
  );
  const draft = linkDraftRef.current;
  const endpoint = draft ? parts.find(p => p.id === draft.fromId) : selectedPart;
  const editable = endpoint ? links.filter(l => {
    if (level?.links.some(f => f.id === l.id)) return false;
    if (!draft) return touches(l, endpoint.id);
    return l.type === draft.type && (draft.type === 'rope'
      ? occupies(l, endpoint, draft.fromSide) : touches(l, endpoint.id));
  }) : [];
  const singleLink = editable.length === 1 ? editable[0] : null;
  const linkMessage = editable.length
    ? 'Tap a ring to connect or a minus to disconnect.'
    : draft?.type !== 'rope'
      ? 'Tap a highlighted part to connect. Tap empty space to cancel.'
      : isSandbox
        ? 'Tap gold pulleys in order if needed, then a teal ring. Tap empty space to cancel.'
        : 'Choose a path for the rope and finish at a teal ring. Tap empty space to cancel.';

  const showLength = (canResizeAll || selectedPart?.type === 'fuse') && selectedPart && !selectedPart.locked && hasAdjustableLength(selectedPart.type);
  function togglePieceLock() {
    if (!selectedPart || !isSandbox) return;
    soundEngine.playUiClick(540);
    setToast(null);
    editPart(selectedPart.id, p => ({ ...p, locked: !p.locked }));
  }

  const selectedSpec = selectedPart ? PART_CATALOG[selectedPart.type] : undefined;
  let partTip: string | undefined;
  if (selectedPart && selectedSpec && !isDragging) {
    if (selectedSpec.wireSource) {
      partTip = selectedSpec.description;
    } else if (isSandbox && selectedPart.locked) {
      partTip = 'This piece is locked in place. You can still connect it or run the machine.';
    } else if (isSandbox && (showLength || sandboxTips.has(selectedPart.type))) {
      partTip = selectedSpec.description;
    }
  }
  const selectedResponse = selectedPart && !isDragging && links.some(link => link.type === 'wire' && link.toId === selectedPart.id)
    ? wireResponse(selectedPart, links) : undefined;

  const missingPower = useMemo(() => unconnectedPowerLoads(parts, links), [parts, links]);
  let powerNotice: string | undefined;
  if (mode === 'play' && missingPower.length) {
    powerNotice = missingPower.length === 1
      ? `${PART_CATALOG[missingPower[0].type].name} needs a power supply.`
      : `${missingPower.length} devices need a power supply.`;
  } else if (selectedPart?.props?.requiresPower && !isDragging) {
    powerNotice = missingPower.includes(selectedPart) ? 'Needs a power supply.' : 'Power supply connected.';
  }

  const puzzleNumber = level ? levelNumber(level.id) : 0;
  const levelCaption = level
    ? `LEVEL ${String(puzzleNumber).padStart(2, '0')} · ${level.title}`
    : 'SANDBOX';

  const messageOnRight = level?.parts.some(p => {
    const { halfWidth, halfHeight } = selectionFrame(p);
    return p.x - halfWidth < 565 && p.y + halfHeight > 654;
  });

  return (
    <div className="game-shell workshop-shell">
      <div ref={containerRef} className={`game-frame workshop${isSandbox ? ' sandbox' : ''}`}
        data-adjustable={canResizeAll || inventory.some(item => item.type === 'fuse')}>
        <div className="playfield">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onClick={() => {
              const sim = simRef.current;
              if (modeRef.current === 'play' && sim && !sim.isWon()) handleReset();
            }}
            style={{ cursor: isLinking ? 'crosshair' : mode === 'play' && !wonInfo ? 'pointer' : 'default' }}
          />
          {isSandbox && mode === 'build' && !parts.length && (
            <section aria-label="Example machines" className="sandbox-examples frosted-pill">
              <h2>Try a machine</h2>
              <div>
                {SANDBOX_EXAMPLES.map(example => (
                  <button key={example.name} onClick={() => {
                    soundEngine.playUiClick(600);
                    dispatch({ type: 'edit', change: () => ({ parts: example.parts, links: example.links }) });
                    setSelectedId(null);
                    ghostTrailsRef.current = [];
                    showToastMsg(example.tip);
                  }}>
                    <PartThumbnail type={example.icon} size={46} />
                    {example.name}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="rotate-note">
          <Smartphone size={16} aria-hidden="true" /> Rotate for a bigger board
        </div>
        <TopTransportBar
          physicsReady={!!Simulation}
          mode={mode}
          paused={paused}
          simSpeed={simSpeed}
          caption={levelCaption}
          isSandbox={isSandbox}
          onPlay={handlePlay}
          onTogglePause={handleTogglePause}
          onCycleSpeed={handleCycleSpeed}
          onReset={handleReset}
          canUndo={!history.draft && history.past.length > 0}
          canRedo={!history.draft && history.future.length > 0}
          onHistory={stepHistory}
          autoReset={autoReset}
          onToggleAutoReset={handleToggleAutoReset}
          onBack={onBack}
          showHint={showHint}
          onToggleHint={level ? () => {
            cancelLink();
            setShowHint(h => !h);
            setSelectedId(null);
          } : undefined}
          onSaveSandbox={handleSaveSandbox}
          onLoadSandbox={handleLoadSandbox}
          onClearSandbox={handleClearSandbox}
        />

        {/* Right-Edge Parts Tray (Campaign narrow strip / Sandbox categorized drawer) */}
        <PartsTray
          isSandbox={isSandbox}
          disabled={mode === 'play'}
          inventory={inventory}
          selected={isDragging || isLinking ? null : selectedPart}
          onToggleLock={togglePieceLock}
          onStartSpawn={handleStartSpawn}
        />

        {/* Position the toolbar below parts close to the transport controls. */}
        {selectedPart && mode === 'build' && !isDragging && !isLinking && (
          <div
            className={`part-actions frosted-pill${showLength ? ' with-length' : ''}`}
            style={actionPosition(selectedPart, Boolean(showLength))}
          >
            {!selectedPart.locked && PART_CATALOG[selectedPart.type].rotatable && (
              <>
                <button
                  onClick={() => handleStepRotateSelected(-15)}
                  title="Rotate Left (Q)"
                  className="part-action"
                >
                  <RotateCcw size={15} />
                </button>
                <button
                  onClick={() => handleStepRotateSelected(15)}
                  title="Rotate Right (E)"
                  className="part-action"
                >
                  <RotateCw size={15} />
                </button>
              </>
            )}
            {!selectedPart.locked && PART_CATALOG[selectedPart.type].flippable && (
              <button
                onClick={handleFlipSelected}
                title="Flip Direction (F)"
                className="part-action"
              >
                <FlipHorizontal2 size={15} />
              </button>
            )}
            {options.map(option => (
              <button
                key={option.fromSide ?? option.type}
                onClick={() => startLink(selectedPart, option)}
                title={option.fromSide ? `Tie the ${option.fromSide < 0 ? 'left' : 'right'} end` : `Connect ${option.type}`}
                className="piece-lock link-tool"
                data-link-type={option.type}
              >
                <Cable size={14} />
                {option.fromSide === -1 ? 'Left rope' : option.fromSide === 1 ? 'Right rope' : option.type}
              </button>
            ))}
            {singleLink && (
              <button className="disconnect" onClick={() => removeLink(singleLink)}
                title={`Disconnect ${singleLink.type}`} aria-label={`Disconnect ${singleLink.type}`}>
                <Link2Off size={16} />
              </button>
            )}
            {isSandbox && !selectedPart.locked && selectedPart.type === 'candle' &&
              !links.some(l => l.type === 'wire' && l.toId === selectedPart.id) && (
              <button className="piece-lock" onClick={() => editPart(selectedPart.id, p => ({
                ...p, props: { ...p.props, initiallyPowered: p.props?.initiallyPowered === false ? undefined : false },
              }))}>
                <Lightbulb size={14} /> {selectedPart.props?.initiallyPowered === false ? 'Start lit' : 'Start unlit'}
              </button>
            )}
            {isSandbox && (
              <button
                className="piece-lock mobile-lock"
                title={selectedPart.locked ? 'Unlock to edit this piece' : 'Protect this piece from moving or being deleted while building'}
                onClick={togglePieceLock}
              >
                {selectedPart.locked ? <><Unlock size={14} /> Unlock</> : <><Lock size={14} /> Lock</>}
              </button>
            )}
            {!selectedPart.locked && (
              <button
                onClick={handleDeleteSelected}
                title="Remove part (Delete)"
                className="part-action remove"
              >
                <Trash2 size={15} />
              </button>
            )}
            {showLength && (
              <PartLength part={selectedPart} parts={parts}
                onBeginDrag={pointerId => { lengthPointer.current = pointerId; }}
                onChange={width => {
                  editPart(selectedPart.id, p => ({ ...p, props: { ...p.props, width } }), lengthPointer.current !== null);
                }} />
            )}
          </div>
        )}

        {selectedLine && (
          <div className="part-actions frosted-pill" style={toolbarPosition(selectedLine.at.x,
            selectedLine.at.y < 160 ? selectedLine.at.y + 46 : selectedLine.at.y - 46)}>
            <button className="disconnect" onClick={() => removeLink(selectedLine.link)}>
              <Link2Off size={16} /> Disconnect {selectedLine.link.type}
            </button>
            <button aria-label="Cancel" onClick={cancelLink}><X size={15} /></button>
          </div>
        )}
        <BoardMessages
          alignRight={messageOnRight}
          goal={level?.goalDescription}
          hint={showHint ? level?.hint : undefined}
          progress={mode === 'play' ? progress : undefined}
          failure={workshopError ?? runFailure}
          power={powerNotice}
          wire={selectedResponse ? wireNotices[selectedResponse] : undefined}
          tip={partTip}
          toast={toast}
          connection={draft ? { text: linkMessage, disconnect: singleLink ? () => removeLink(singleLink) : undefined } : undefined}
        />
        <span className="mobile-caption">{level ? `${puzzleNumber} · ${level.title}` : 'SANDBOX'}</span>
        {mode === 'build' && !isLinking && !selectedPart && !selectedLine && (
          <span className="touch-tip">Tap to add a part or drag it into place.</span>
        )}

        {mode === 'play' && !wonInfo && (
          <span className="touch-tip">Tap the board to stop and edit.</span>
        )}

        {wonInfo && level && (
          <VictoryModal
            levelNumber={puzzleNumber}
            levelTitle={level.title}
            partsUsed={wonInfo.partsUsed}
            elapsedSeconds={wonInfo.elapsed}
            hasNextLevel={hasNextLevel}
            onNextLevel={() => onNextLevel?.()}
            onReplay={handleReset}
          />
        )}
      </div>
    </div>
  );
};

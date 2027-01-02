import { useEffect, type RefObject } from 'react';
import { BOARD_HEIGHT, BOARD_WIDTH, type GhostTrail, type LevelDefinition, type PartInstance, type RuntimePartState } from '../types/game';
import { isPartDrag, type BoardInteraction } from '../engine/boardInteraction';
import { resolveDrives } from '../engine/drives';
import { computeLasers } from '../engine/laser';
import type { PhysicsSimulation } from '../engine/simulation';
import { initialPartPower, wireResponse } from '../engine/wireControl';
import { createCelebration, type Celebration } from '../renderer/celebration';
import { paintWorkshopBackdrop, type WorkshopBackdrop } from '../renderer/boardBackdrop';
import { drawPuzzleMarker } from '../renderer/puzzleMarkers';
import { renderScene } from '../renderer/sceneRenderer';
import { subscribeSpriteLoad } from '../renderer/spriteAtlas';
import { positionGuides } from '../renderer/trails';
import { drawTouchLoupe } from '../renderer/touchLoupe';
import { soundEngine } from '../audio/soundEngine';
import type { PersonalBests } from '../levels/campaignProgress';
import type { SimSpeed } from './TopTransportBar';
import type { WorkshopBuild, WorkshopSelection, WorkshopView } from './useWorkshopPointer';

export type WorkshopRuntime = {
  mode: 'build' | 'play';
  sim: PhysicsSimulation | null;
  lastRun: { build: WorkshopBuild; trails: GhostTrail[] } | null;
  celebration: Celebration | null;
  paused: boolean;
  speed: SimSpeed;
  autoReset: boolean;
  placementGuides: boolean;
  ballTrails: boolean;
  connectionHints: boolean;
};

export type WinInfo = { partsUsed: number; elapsed: number; bests?: PersonalBests };

interface LoopOptions {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  guideRef: RefObject<SVGPathElement | null>;
  backdropRef: RefObject<HTMLCanvasElement | null>;
  repaintRef: RefObject<(() => void) | null>;
  runRef: RefObject<WorkshopRuntime>;
  buildRef: RefObject<WorkshopView>;
  interactionRef: RefObject<BoardInteraction>;
  selectionRef: RefObject<WorkshopSelection>;
  linkPaths: RefObject<Map<string, Path2D>>;
  hintRef: RefObject<PartInstance | undefined>;
  level?: LevelDefinition;
  onLevelComplete?: (levelId: number, partsUsed: number, elapsedSeconds: number) => PersonalBests;
  handleReset: () => void;
  handleFrameError: (error: unknown) => void;
  setProgress: (progress: string, satisfied: number) => void;
  setResetRemaining: (remaining: number | null) => void;
  setRunFailure: (failure: string | null) => void;
  setWonInfo: (info: WinInfo) => void;
}

export function previewParts(parts: WorkshopBuild['parts'], links: WorkshopBuild['links']): RuntimePartState[] {
  const states = parts.map(part => {
    const wired = links.some(link => link.type === 'wire' && link.toId === part.id);
    const beltDriven = links.some(link => link.type === 'belt' && link.toId === part.id);
    const response = wired ? wireResponse(part, links) : undefined;
    return {
      ...part,
      powered: initialPartPower(part, wired, beltDriven),
      awaitingSignal: response === 'on' || response === 'light',
      triggered: false,
      animProgress: 0,
      spinAngle: 0,
      beamAngle: 0,
    };
  });
  resolveDrives(states, links, 0);
  return states;
}

export function useWorkshopLoop({ canvasRef, backdropRef, guideRef, repaintRef, runRef, buildRef, interactionRef, selectionRef, linkPaths, hintRef,
  level, onLevelComplete, handleReset, handleFrameError, setProgress, setResetRemaining, setRunFailure, setWonInfo }: LoopOptions) {
  // Build repaints are scheduled by edits. Play keeps a fixed-timestep clock.
  useEffect(() => {
    const canvas = canvasRef.current;
    const guides = guideRef.current;
    const backdrop = backdropRef.current;
    const field = canvas?.parentElement;
    if (!canvas || !backdrop || !field || !guides) return;
    let background: WorkshopBackdrop | undefined;
    let backdropKey = '';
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
      const activeSim = runRef.current.sim;
      if (runRef.current.mode === 'play' && activeSim && !runRef.current.paused) {
        accumulator += frameDt * runRef.current.speed;
        const fixedDt = 1 / 60;
        let steps = 0;
        while (accumulator >= fixedDt && steps < 4) {
          activeSim.step(fixedDt);
          accumulator -= fixedDt;
          steps++;
        }

        if (activeSim.objectives) setProgress(activeSim.objectives.status, activeSim.objectives.satisfied);
        const failure = activeSim.getRunFailure();
        setRunFailure(failure ? `${failure.message} Tap the board to try again.` : null);

        // Drain audio & VFX events
        for (const ev of activeSim.drainSounds()) {
          soundEngine.playSimEvent(ev);
          if (ev.type === 'goal_win') {
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            runRef.current.celebration = createCelebration(ev, reduced);
            if (level) {
              const partsUsed = Math.max(0, buildRef.current.parts.length - level.parts.length);
              const elapsed = activeSim.getWinTime();
              const bests = onLevelComplete?.(level.id, partsUsed, elapsed);
              // Let the confetti open first. A reset during the burst cancels this result.
              popupTimer = window.setTimeout(() => {
                if (runRef.current.sim === activeSim) setWonInfo({ partsUsed, elapsed, bests });
              }, 520);
            }
          }
        }
        if (level && !activeSim.isWon()) {
          const deadline = Math.min(level.autoResetAfter, failure ? failure.at + 2 : Infinity);
          const remaining = Math.max(0, Math.ceil(deadline - activeSim.getElapsedSeconds()));
          setResetRemaining(remaining);
          if (runRef.current.autoReset && remaining === 0) {
            accumulator = 0;
            handleReset();
            setRunFailure(`${failure?.message ?? 'Time ran out.'} Back to Build.`);
          }
        } else {
          setResetRemaining(null);
        }
      }

      const burst = runRef.current.celebration;
      if (burst) {
        burst.age += frameDt;
        if (burst.age >= burst.duration) runRef.current.celebration = null;
      }

      const sim = runRef.current.sim;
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

        if (runRef.current.mode === 'play' && sim) {
          renderParts = sim.getStates();
          lasers = sim.getLaserSegments();
        } else {
          const { parts, links } = buildRef.current;
          renderParts = previewParts(parts, links);
          lasers = computeLasers(renderParts, true, links).segments;
        }

        const current = interactionRef.current;
        const drag = isPartDrag(current) ? current : null;
        // Keep the path as a guide during a drag. Committing changes the
        // history snapshot, and undo restores the exact one we ran.
        const { lastRun } = runRef.current;
        renderScene(ctx, {
          background,
          parts: renderParts,
          objectives: level?.objectives,
          hintPlacement: hintRef.current,
          links: buildRef.current.links,
          portsFor: buildRef.current.portsFor,
          ropes: sim?.getRopes(),
          lasers,
          ghostTrails: lastRun?.build === buildRef.current.committed ? lastRun.trails : [],
          connectionHints: runRef.current.connectionHints,
          showBallTrails: runRef.current.ballTrails,
          celebration: runRef.current.celebration,
          mode: runRef.current.mode,
          selectedId: selectionRef.current.partId,
          hoveredPort: current.kind === 'idle' ? selectionRef.current.hover : undefined,
          selectedLinkId: selectionRef.current.line?.link.id,
          linkPaths: linkPaths.current,
          draggingId: drag?.kind === 'move' ? drag.partId : null,
          rotating: drag?.kind === 'rotate',
          overlapPoint: drag?.overlapPoint ?? null,
          linkStart: current.kind === 'linkStart' ? current : undefined,
          linkDraft: current.kind === 'connect' ? current.draft : null,
          timeSec: sim?.getElapsedSeconds() ?? 0,
        });

        if (level?.act === 'custom' && !sim && !drag && current.kind === 'idle' && !selectionRef.current.partId) {
          level.objectives?.forEach((goal, i) => {
            const target = level.parts.find(p => p.id === goal.targets[0]);
            if (target) drawPuzzleMarker(ctx, target, String(i + 1));
          });
        }

        const center = drag?.kind === 'move' && runRef.current.mode === 'build' && runRef.current.placementGuides
          ? renderParts.find(part => part.id === drag.partId) : undefined;
        if (center) positionGuides(guides, center, canvas.getBoundingClientRect(), background);
        else guides.removeAttribute('d');

        if (drag?.finger && canvas.dataset.zoomed !== 'true' && viewWidth > 0 && viewWidth <= 850) {
          drawTouchLoupe(ctx, viewWidth, drag.finger, !!drag.overlapPoint, center);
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
        if (!frameFailed || runRef.current.sim) {
          window.clearTimeout(popupTimer);
          accumulator = 0;
          handleFrameError(error);
          schedule();
        }
        frameFailed = true;
      } finally {
        if (runRef.current.mode === 'play' || runRef.current.celebration) schedule();
        else {
          lastTs = undefined;
          accumulator = 0;
        }
      }
    };

    function schedule() {
      if (rafId === null) rafId = requestAnimationFrame(tick);
    }

    const measure = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const frame = backdrop.getBoundingClientRect();
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const fitted = field.getBoundingClientRect();
      const key = [frame.width, frame.height, fitted.width, fitted.x - frame.x, fitted.y - frame.y, dpr].join(':');
      if (key !== backdropKey) {
        background = frame.width && fitted.width ? paintWorkshopBackdrop(backdrop, frame, fitted, dpr) : undefined;
        backdropKey = key;
      }
      viewWidth = width;
      targetW = Math.max(BOARD_WIDTH, Math.round(width * dpr));
      targetH = Math.max(BOARD_HEIGHT, Math.round(height * dpr));
      schedule();
    };

    const resize = new ResizeObserver(measure);
    // A caption translates the phone board without resizing it.
    const caption = new MutationObserver(measure);
    caption.observe(field.parentElement!, { attributes: true, attributeFilter: ['data-caption'] });
    resize.observe(backdrop);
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
      caption.disconnect();
      window.removeEventListener('resize', measure);
      unsubscribeSprites();
    };
  }, [canvasRef, backdropRef, guideRef, repaintRef, runRef, buildRef, interactionRef, selectionRef, linkPaths, hintRef, level,
    onLevelComplete, handleReset, handleFrameError, setProgress, setResetRemaining, setRunFailure, setWonInfo]);

}

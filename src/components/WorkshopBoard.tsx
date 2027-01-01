import React, { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Link2Off, Smartphone, X } from 'lucide-react';
import {
  LevelDefinition,
  PartInstance,
  PartType,
  PLACEMENT_STEP,
} from '../types/game';
import { linkOptions, occupies, touches } from '../engine/linkTargets';
import { buildReducer, initialBuild } from '../engine/buildHistory';
import { restoreBuildDraft, saveBuildDraft } from '../engine/buildDraft';
import { isPartDrag, isPointerEditing } from '../engine/boardInteraction';
import { useWorkshopLoop, type WinInfo, type WorkshopRuntime } from './useWorkshopLoop';
import { useWorkshopPointer, type WorkshopBuild } from './useWorkshopPointer';
import { PART_CATALOG } from '../engine/partCatalog';
import {
  clampToBoard,
  findOverlapPoint,
  hasAdjustableLength,
  selectionFrame,
} from '../engine/geometry';
import { unconnectedPowerLoads } from '../engine/drives';
import { wireResponse } from '../engine/wireControl';
import type { PhysicsSimulation } from '../engine/simulation';
import { soundEngine } from '../audio/soundEngine';
import { SimSpeed, TopTransportBar } from './TopTransportBar';
import { SelectedPartActions, toolbarPosition } from './SelectedPartActions';
import { useSandboxFiles } from './useSandboxFiles';
import { PartsTray } from './PartsTray';
import { SANDBOX_EXAMPLES } from '../levels/sandboxExamples';
import { levelNumber } from '../levels/campaignLevels';
import type { PersonalBests } from '../levels/campaignProgress';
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
  onLevelComplete?: (levelId: number, partsUsed: number, elapsedSeconds: number) => PersonalBests;
  onNextLevel?: () => void;
}

const AUTO_RESET_KEY = 'tim_auto_reset';

const arrowSteps = new Map([
  ['ArrowLeft', [-PLACEMENT_STEP, 0]],
  ['ArrowRight', [PLACEMENT_STEP, 0]],
  ['ArrowUp', [0, -PLACEMENT_STEP]],
  ['ArrowDown', [0, PLACEMENT_STEP]],
]);

function loadAutoReset(): boolean {
  try {
    return localStorage.getItem(AUTO_RESET_KEY) !== 'false';
  } catch {
    return true;
  }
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
  const [history, dispatch] = useReducer(buildReducer, level, restoreBuildDraft);
  const { parts, links, inventory } = history.draft ?? history.present;
  const savedBuild = useRef(history.present);
  useLayoutEffect(() => {
    if (savedBuild.current === history.present) return;
    saveBuildDraft(level, history.present);
    savedBuild.current = history.present;
  }, [level, history.present]);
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
  const linkPaths = useRef(new Map<string, Path2D>());
  const [hintStep, setHintStep] = useState(0);
  const referencePart = level?.solutionParts?.[0];
  const hintCount = referencePart ? 3 : 2;
  const hintPlacement = hintStep === 3 ? referencePart : undefined;
  const hintText = hintPlacement
    ? `The outline shows one place to put the ${PART_CATALOG[hintPlacement.type].name.toLowerCase()}.`
    : level?.hints[hintStep - 1];
  const hintRef = useRef(hintPlacement);
  const [toast, setToast] = useState<string | null>(null);
  const [progress, setProgress] = useState('');
  const [resetRemaining, setResetRemaining] = useState<number | null>(null);
  const [runFailure, setRunFailure] = useState<string | null>(null);
  const [workshopError, setWorkshopError] = useState<string | null>(null);

  const [wonInfo, setWonInfo] = useState<WinInfo | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const repaintRef = useRef<(() => void) | null>(null);
  const repaint = useCallback(() => repaintRef.current?.(), []);
  const buildRef = useRef({ parts, links });
  const runRef = useRef<WorkshopRuntime>({
    mode, paused, speed: simSpeed, autoReset, sim: null, ghostTrails: [], celebration: null,
  });
  const showToastMsg = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  const { interaction, interactionRef, selection, selectionRef, setSelectedId, cancelInteraction, beginResize, cancelLink,
    handleStartSpawn, handleCanvasPointerDown, handleDeleteSelected, handleFlipSelected, handleStepRotateSelected,
    startLink, removeLink } = useWorkshopPointer({ canvasRef, buildRef, runRef, linkPaths, editPart, dispatch,
      level, isSandbox, canResizeAll, repaint, setToast, showToastMsg });
  const { partId: selectedId, line: selectedLine } = selection;
  const isDragging = isPartDrag(interaction);
  const isLinking = interaction.kind === 'connect';

  useLayoutEffect(() => {
    buildRef.current = { parts, links };
    hintRef.current = hintPlacement;
    runRef.current.mode = mode;
    runRef.current.paused = paused;
    runRef.current.speed = simSpeed;
    runRef.current.autoReset = autoReset;
    repaint();
  }, [parts, links, hintPlacement, mode, paused, simSpeed, autoReset, selectedId, selectedLine, interaction, repaint]);

  useEffect(() => {
    const runtime = runRef.current;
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
      runtime.sim?.destroy();
      runtime.sim = null;
    };
  }, []);

  const stepHistory = useCallback((type: 'undo' | 'redo') => {
    if (runRef.current.mode !== 'build' || isPointerEditing(interactionRef.current)) return;
    cancelLink();
    setToast(null);
    setWorkshopError(null);
    setRunFailure(null);
    dispatch({ type });
  }, [cancelLink, interactionRef]);

  const stopRun = useCallback((keepTrails: boolean) => {
    const sim = runRef.current.sim;
    runRef.current.sim = null;
    runRef.current.celebration = null;
    runRef.current.mode = 'build';
    setMode('build');
    setProgress('');
    setResetRemaining(null);
    setRunFailure(null);
    setPaused(false);
    setWonInfo(null);
    repaint();
    if (sim) {
      try {
        if (keepTrails) runRef.current.ghostTrails = sim.getGhostTrails();
      } finally {
        sim.destroy();
      }
    }
  }, [repaint]);

  // Start simulation
  const handlePlay = useCallback(() => {
    if (!Simulation || isPointerEditing(interactionRef.current)) return;
    soundEngine.playUiClick(620);
    if (runRef.current.sim) stopRun(false);
    runRef.current.celebration = null;
    cancelLink();
    setSelectedId(null);
    setWonInfo(null);
    setWorkshopError(null);

    try {
      runRef.current.sim = new Simulation(buildRef.current.parts, buildRef.current.links,
        level?.objectives, { detectFailure: !!level });
    } catch (error) {
      console.error('Could not start the contraption', error);
      setWorkshopError('The contraption could not start. Edit the build and try again.');
      return;
    }
    setProgress('');
    setResetRemaining(level?.autoResetAfter ?? null);
    setRunFailure(null);
    setMode('play');
    setPaused(false);
  }, [Simulation, level, cancelLink, stopRun, interactionRef, setSelectedId]);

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
    showToastMsg(enabled ? 'Auto reset on.' : 'Auto reset off.');
  }

  const handleTogglePause = useCallback(() => {
    if (runRef.current.mode !== 'play') return;
    soundEngine.playUiClick(520);
    setPaused((p) => !p);
  }, []);

  const handleCycleSpeed = useCallback(() => {
    soundEngine.playUiClick(580);
    setSimSpeed((s) => (s === 1 ? 0.25 : s === 0.25 ? 2 : 1));
  }, []);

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
      if (isPointerEditing(interactionRef.current)) return;
      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase();
        if (key === 'z' || key === 'y') {
          e.preventDefault();
          stepHistory(key === 'y' || e.shiftKey ? 'redo' : 'undo');
        }
        return;
      }
      const step = arrowSteps.get(e.key);
      if (step) {
        const id = selectionRef.current.partId;
        if (!id || runRef.current.mode !== 'build' ||
          interactionRef.current.kind !== 'idle' || e.target instanceof HTMLInputElement) return;
        e.preventDefault();
        const [dx, dy] = step;
        editPart(id, (part, board) => {
          if (part.locked) return part;
          const moved = { ...part, x: part.x + dx, y: part.y + dy };
          const clamped = clampToBoard(moved, canResizeAll);
          if (clamped.x !== moved.x || clamped.y !== moved.y || findOverlapPoint(moved, board)) return part;
          return moved;
        });
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (runRef.current.mode === 'build') handlePlay();
        else handleTogglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        if (runRef.current.mode === 'play') handleReset();
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        if (selectedLine) {
          e.preventDefault();
          removeLink(selectedLine.link);
        } else if (interactionRef.current.kind === 'connect') cancelLink();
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
    handleFlipSelected, interactionRef, setSelectedId, selectionRef, editPart, canResizeAll,
  ]);

  const handleFrameError = useCallback((error: unknown) => {
    console.error('Workshop frame failed', error);
    const wasPlaying = runRef.current.mode === 'play';
    try {
      stopRun(false);
    } catch (cleanupError) {
      console.error('Could not release the simulation', cleanupError);
    }
    dispatch({ type: 'cancel' });
    cancelInteraction();
    setWorkshopError(wasPlaying
      ? 'The run stopped unexpectedly. Your build is ready to edit.'
      : 'The board could not draw. Try Undo or return to Levels.');
  }, [stopRun, cancelInteraction]);

  useWorkshopLoop({ canvasRef, repaintRef, runRef, buildRef, interactionRef, selectionRef, linkPaths, level, hintRef,
    onLevelComplete, handleReset, handleFrameError, setProgress, setResetRemaining, setRunFailure, setWonInfo });

  const applySandboxImport = useCallback(({ parts, links }: WorkshopBuild) => {
    setSelectedId(null);
    cancelLink();
    if (runRef.current.mode === 'play') handleReset();
    dispatch({ type: 'edit', change: () => ({ parts, links }) });
    setWorkshopError(null);
    runRef.current.ghostTrails = [];
  }, [setSelectedId, cancelLink, handleReset]);

  const { save: handleSaveSandbox, load: handleLoadSandbox, cancelImport: cancelSandboxImport } =
    useSandboxFiles(buildRef, interactionRef, applySandboxImport, showToastMsg);

  const handleClearBoard = useCallback(() => {
    cancelSandboxImport();
    handleReset();
    dispatch({ type: 'cancel' });
    dispatch({ type: 'edit', change: () => initialBuild(level).present });
    runRef.current.ghostTrails = [];
    setSelectedId(null);
    cancelLink();
    setToast(null);
  }, [level, handleReset, cancelLink, cancelSandboxImport, setSelectedId]);

  // Compute floating contextual action pill above selected part (Pass 2B!)
  const selectedPart = useMemo(
    () => (mode === 'build' && selectedId ? parts.find((p) => p.id === selectedId) ?? null : null),
    [mode, selectedId, parts]
  );

  const options = useMemo(
    () => selectedPart ? linkOptions(selectedPart, parts, level?.links) : [],
    [selectedPart, parts, level]
  );
  const draft = interaction.kind === 'connect' ? interaction.draft : null;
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
  const canToggleCandle = isSandbox && selectedPart?.type === 'candle' && !selectedPart.locked &&
    !links.some(l => l.type === 'wire' && l.toId === selectedPart.id);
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
      <div className={`game-frame workshop${isSandbox ? ' sandbox' : ''}`}
        data-adjustable={canResizeAll || inventory.some(item => item.type === 'fuse')}>
        <div className="playfield">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onClick={() => {
              const sim = runRef.current.sim;
              if (runRef.current.mode === 'play' && sim && !sim.isWon()) handleReset();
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
                    runRef.current.ghostTrails = [];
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
          hintControl={level ? {
            label: hintStep === hintCount ? 'Hide puzzle hint' : `Show hint ${hintStep + 1} of ${hintCount}`,
            advance: () => {
              cancelLink();
              setHintStep(step => (step + 1) % (hintCount + 1));
              setSelectedId(null);
            },
          } : undefined}
          onSaveSandbox={handleSaveSandbox}
          onLoadSandbox={handleLoadSandbox}
          onClearBoard={handleClearBoard}
          canClearBoard={!history.draft && (
            history.present.parts.length > (level?.parts.length ?? 0) ||
            history.present.links.length > (level?.links.length ?? 0)
          )}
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

        {selectedPart && !isDragging && !isLinking && (
          <SelectedPartActions
            part={selectedPart}
            isSandbox={isSandbox}
            options={options}
            singleLink={singleLink}
            onRotate={handleStepRotateSelected}
            onFlip={handleFlipSelected}
            onLink={option => startLink(selectedPart, option)}
            onDisconnect={removeLink}
            onLock={togglePieceLock}
            onDelete={handleDeleteSelected}
            onToggleCandle={canToggleCandle ? () => editPart(selectedPart.id, part => ({
              ...part, props: { ...part.props, initiallyPowered: part.props?.initiallyPowered === false ? undefined : false },
            })) : undefined}
            length={showLength ? {
              parts, begin: beginResize,
              change: width => editPart(selectedPart.id, part => ({ ...part, props: { ...part.props, width } }),
                interactionRef.current.kind === 'resize'),
            } : undefined}
          />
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
          hint={hintText && `Hint ${hintStep} of ${hintCount} · ${hintText}`}
          progress={mode === 'play' ? [
            progress,
            autoReset && resetRemaining !== null ? `Auto reset in ${resetRemaining}s` : '',
          ].filter(Boolean).join(' · ') : undefined}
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
            bests={wonInfo.bests}
            hasNextLevel={hasNextLevel}
            onNextLevel={() => onNextLevel?.()}
            onReplay={handleReset}
          />
        )}
      </div>
    </div>
  );
};

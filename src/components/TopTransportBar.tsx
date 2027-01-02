import {
  Play,
  Pause,
  StepForward,
  RotateCcw,
  Undo2,
  Redo2,
  TimerReset,
  ArrowLeft,
  Flag,
  HelpCircle,
  Download,
  Upload,
  Trash2,
  Eye,
  Puzzle,
} from 'lucide-react';
import { AudioControls } from './AudioControls';
import { ToolbarPopover } from './ToolbarPopover';
import { ViewOptions, type ViewOptionsProps } from './ViewOptions';

export type SimSpeed = 1 | 0.25 | 2;

interface TopTransportBarProps {
  physicsReady: boolean;
  mode: 'build' | 'play';
  paused: boolean;
  simSpeed: SimSpeed;
  caption: React.ReactNode;
  isSandbox: boolean;
  playtest?: boolean;
  onCreatePuzzle?: () => void;
  onPlay: () => void;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
  onReset: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onHistory: (type: 'undo' | 'redo') => void;
  autoReset: boolean;
  onToggleAutoReset: () => void;
  viewOptions: ViewOptionsProps;
  onBack: () => void;
  goalControl?: { visible: boolean; setVisible: (visible: boolean) => void };
  hintControl?: { label: string; advance: () => void };
  onSaveSandbox: () => void;
  onLoadSandbox: () => void;
  onClearBoard: () => void;
  canClearBoard: boolean;
}

export function TopTransportBar({
  physicsReady,
  mode,
  paused,
  simSpeed,
  caption,
  isSandbox,
  playtest,
  onCreatePuzzle,
  onPlay,
  onTogglePause,
  onCycleSpeed,
  onReset,
  canUndo,
  canRedo,
  onHistory,
  autoReset,
  onToggleAutoReset,
  viewOptions,
  onBack,
  goalControl,
  hintControl,
  onSaveSandbox,
  onLoadSandbox,
  onClearBoard,
  canClearBoard,
}: TopTransportBarProps) {
  const running = mode === 'play' && !paused;
  const speed = simSpeed === 0.25 ? 'Slow-Mo' : simSpeed === 2 ? 'Fast' : 'Normal';
  return (
    <div className="board-controls">
      <div className="frosted-pill utility-panel">
        <button className="workshop-back" onClick={onBack} title={playtest ? 'Back to creator' : 'Back to Workshop Menu'}>
          <ArrowLeft />
          <span>{playtest ? 'Creator' : isSandbox ? 'Sandbox' : 'Levels'}</span>
        </button>
        <div className="utility-divider" />
        {isSandbox ? (
          <>
            <button className="create-puzzle" onClick={onCreatePuzzle} disabled={mode !== 'build'}
              title="Create puzzle" aria-label="Create puzzle"
              onKeyDown={event => { if (event.code === 'Space') event.stopPropagation(); }}>
              <Puzzle /><span>Create puzzle</span>
            </button>
            <button onClick={onSaveSandbox} title="Export contraption JSON"><Download /></button>
            <button onClick={onLoadSandbox} title="Import contraption JSON"><Upload /></button>
          </>
        ) : (
          <>
            {goalControl && (
              <button onClick={() => goalControl.setVisible(!goalControl.visible)} aria-expanded={goalControl.visible}
                title={goalControl.visible ? 'Hide level goal' : 'Show level goal'}
                onKeyDown={event => {
                  if (event.code === 'Space') event.stopPropagation();
                }}>
                <Flag aria-hidden="true" />
              </button>
            )}
            {hintControl && (
              <button onClick={hintControl.advance} title={hintControl.label} aria-label={hintControl.label}>
                <HelpCircle />
              </button>
            )}
            <button
              className="auto-reset-toggle"
              aria-label="Auto reset on failure"
              aria-pressed={autoReset}
              title="Auto reset on failure"
              onClick={onToggleAutoReset}
              onKeyDown={event => {
                if (event.code === 'Space') event.stopPropagation();
              }}
            >
              <TimerReset aria-hidden="true" />
              <span>Auto</span>
            </button>
          </>
        )}
        <button onClick={onClearBoard} title="Clear board" aria-label="Clear board" disabled={!canClearBoard}>
          <Trash2 />
        </button>
        <div className="utility-divider" />
        <button title="Undo (Ctrl/⌘ Z)" aria-label="Undo" disabled={mode !== 'build' || !canUndo}
          onClick={() => onHistory('undo')}><Undo2 /></button>
        <button title="Redo (Ctrl/⌘ Shift Z)" aria-label="Redo" disabled={mode !== 'build' || !canRedo}
          onClick={() => onHistory('redo')}><Redo2 /></button>
        <ToolbarPopover label="View options" icon={<Eye />}>
          <ViewOptions {...viewOptions} />
        </ToolbarPopover>
        <AudioControls />
      </div>

      <div className="frosted-pill transport-panel">
        <div className="transport-buttons">
          <button
            className="run-button"
            disabled={running || !physicsReady}
            onClick={mode === 'build' ? onPlay : onTogglePause}
            title={mode === 'build' ? 'Run contraption (Space)' : 'Resume'}
          >
            <Play fill="currentColor" />
            <span className="transport-label">{mode === 'build' ? 'Play' : 'Resume'}</span>
          </button>
          <button className="pause-button" disabled={!running} onClick={onTogglePause} title="Pause">
            <Pause fill="currentColor" />
            <span className="transport-label">Pause</span>
          </button>
          <button
            className="speed-button"
            data-adjusted={simSpeed !== 1}
            onClick={onCycleSpeed}
            title={`Speed: ${speed} (${simSpeed}x)`}
          >
            <StepForward fill="currentColor" />
            <span>{simSpeed}×</span>
          </button>
          <button onClick={onReset} title="Stop & Reset (R)">
            <RotateCcw />
            <span className="transport-label">Reset</span>
          </button>
        </div>
        {!isSandbox && <div className="level-caption" title={typeof caption === 'string' ? caption : undefined}>{caption}</div>}
      </div>
    </div>
  );
}

import { useState, type ComponentProps } from 'react';
import { Check, Download, Flag, Info, LayoutGrid, Lightbulb, Link2Off, Menu,
  Pause, Play, Puzzle, Redo2, RotateCcw, Scan, TimerReset, Trash2, Undo2, Upload, Volume2, Wrench, X, ZoomIn } from 'lucide-react';
import type { BoardInteraction } from '../engine/boardInteraction';
import { PART_CATALOG, partDescription } from '../engine/partCatalog';
import { LEVEL_CODES } from '../levels/levelCodes';
import { SANDBOX_EXAMPLES } from '../levels/sandboxExamples';
import type { LevelDefinition, PartLink } from '../types/game';
import { AudioControls } from './AudioControls';
import { PartThumbnail } from './PartThumbnail';
import { PhoneConnections } from './PhoneConnections';
import { PhoneDialog } from './PhoneDialog';
import { PhoneEditor, type EditorActions } from './PhoneEditor';
import { PhoneParts } from './PhoneParts';
import type { TopTransportBar } from './TopTransportBar';
import { ViewOptions } from './ViewOptions';
import { linkTools } from './linkTools';
import './PhoneWorkshop.css';

type Transport = ComponentProps<typeof TopTransportBar>;
type Sheet = 'goal' | 'menu' | 'sound' | 'examples' | 'info';

interface PhoneProps {
  height: number;
  caption: boolean;
  level?: LevelDefinition;
  number: number;
  transport: Transport;
  tray: Omit<ComponentProps<typeof PhoneParts>, 'height' | 'sandbox' | 'active'>;
  interaction: BoardInteraction;
  editor: EditorActions | null;
  line?: PartLink;
  connections: Pick<ComponentProps<typeof PhoneConnections>, 'targets' | 'onConnect'>;
  linkMessage: string;
  onDone: () => void;
  onRemove: (link: PartLink) => void;
  onExample: (example: typeof SANDBOX_EXAMPLES[number]) => void;
  zoomed: boolean;
  onZoom: () => void;
  toast: string | null;
  failure: string | null;
  hint?: string;
  countdown: number | null;
  progress: string;
  satisfied: number;
  detail?: string;
}

function titleCase(title: string) {
  return title.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

function AutoReset({ transport, countdown }: { transport: Transport; countdown?: number | null }) {
  return <button aria-pressed={transport.autoReset} title="Auto reset on failure" aria-label="Auto reset on failure"
    onClick={transport.onToggleAutoReset}>
    {countdown != null ? <><strong>{countdown}s</strong>Auto</> : <><TimerReset />Auto {transport.autoReset ? 'on' : 'off'}</>}
  </button>;
}

function WorkshopMenu({ transport: t, open, close, showUndo }: {
  transport: Transport; open: (sheet: Sheet) => void; close: () => void; showUndo: boolean;
}) {
  const action = (run: () => void) => () => { close(); run(); };
  return (
    <PhoneDialog title={t.isSandbox ? 'Sandbox' : 'Workshop'} onClose={close}>
      <div className="phone-options">
        <button title={t.playtest ? 'Back to creator' : 'Back to Workshop Menu'} onClick={t.onBack}>
          <LayoutGrid />{t.playtest ? 'Creator' : 'Levels'}
        </button>
        <button onClick={() => open('sound')}><Volume2 />Sound</button>
        <ViewOptions {...t.viewOptions} />
        {t.isSandbox ? <>
          {t.onCreatePuzzle && <button onClick={action(t.onCreatePuzzle)} disabled={t.mode !== 'build'}>
            <Puzzle />Create puzzle
          </button>}
          <button title="Export contraption JSON" onClick={action(t.onSaveSandbox)}><Download />Export</button>
          <button title="Import contraption JSON" onClick={action(t.onLoadSandbox)}><Upload />Import</button>
        </> : <AutoReset transport={t} />}
        {showUndo && <button disabled={t.mode !== 'build' || !t.canUndo} onClick={action(() => t.onHistory('undo'))}><Undo2 />Undo</button>}
        <button disabled={t.mode !== 'build' || !t.canRedo} onClick={action(() => t.onHistory('redo'))}><Redo2 />Redo</button>
        <button disabled={!t.canClearBoard} className="phone-danger" onClick={action(t.onClearBoard)}><Trash2 />Clear board</button>
      </div>
    </PhoneDialog>
  );
}

export function PhoneWorkshop({ height, caption, level, number, transport: t, tray, interaction, editor, line,
  connections, linkMessage, onDone, onRemove, onExample, zoomed, onZoom, toast, failure, hint, countdown, progress, satisfied, detail }: PhoneProps) {
  const [sheet, setSheet] = useState<Sheet>();
  const intro = t.goalControl?.visible;
  const dismissIntro = () => t.goalControl?.setVisible(false);
  const build = t.mode === 'build';
  const running = !build && !t.paused;
  const draft = interaction.kind === 'connect' ? interaction.draft : null;
  const linking = interaction.kind === 'linkStart' ? interaction.type : draft?.type;
  const armed = interaction.kind === 'place' ? interaction.type : undefined;
  const fromTray = interaction.kind === 'move' && interaction.fromInventory;
  const selected = fromTray ? null : editor;
  const showParts = build && !linking && !selected && !line;
  const custom = level?.act === 'custom';
  const num = custom ? (t.playtest ? 'Test' : 'Goal') : String(number).padStart(2, '0');
  const title = level ? (custom ? level.title : titleCase(level.title)) : 'Sandbox';
  const short = height < 296;
  const tiny = height < 248;
  const total = level?.objectives?.length;
  const playLabel = build ? 'Play' : running ? 'Pause' : 'Resume';
  const close = () => setSheet(undefined);
  const open = (next: Sheet) => {
    if (running) t.onTogglePause();
    dismissIntro();
    setSheet(next);
  };
  const brief = () => open(level ? 'goal' : 'examples');

  let label = level ? num + '   ' + title : title;
  let message = level?.goalDescription ?? 'Choose a part or try an example machine.';
  let action = brief;
  let Icon = level ? Lightbulb : Wrench;
  if (level && (!intro || title.length > 15 || message.length > 80)) {
    label = num;
    message = total ? `${title} · ${total} ${total === 1 ? 'goal' : 'goals'}` : title;
    Icon = Flag;
  }
  if (!build) {
    label = running ? 'Running' : 'Paused';
    message = progress || detail || 'Tap the board to stop and edit.';
    action = progress ? brief : t.onReset;
    Icon = progress ? Flag : RotateCcw;
  } else if (linking || armed || line) {
    label = linking ? titleCase(linkTools[linking].name) : armed ? PART_CATALOG[armed].name : 'Connection';
    message = linking ? linkMessage
      : armed ? 'Tap the board to place this part.' : 'Unlink to remove this connection.';
    action = onDone;
    Icon = X;
  } else if (selected) {
    const { part } = selected;
    const degrees = Math.round(part.angle * 180 / Math.PI) % 360;
    label = PART_CATALOG[part.type].name + (PART_CATALOG[part.type].rotatable ? '  ' + degrees + '°' : '');
    message = detail || (part.locked && t.isSandbox ? 'Locked. Starts on the puzzle board.' :
      part.locked ? 'Fixed in place. Tap for details.' :
      zoomed ? 'Drag the board to pan. Tap Fit to zoom out.' : 'Drag to move or tap Zoom for a closer look.');
    action = detail || part.locked ? () => open('info') : onZoom;
    Icon = detail || part.locked ? Info : zoomed ? Scan : ZoomIn;
  }

  return (
    <>
      <div className="phone-left" onPointerDown={dismissIntro}>
        <div className="phone-cluster">
          <button aria-label="Workshop menu" onClick={() => open('menu')}><Menu /></button>
          {level ? <button className="phone-flag" aria-label="Goal and hint" onClick={brief}>
            <Flag />{num}
          </button> : build && <button onClick={brief}><Wrench />Demos</button>}
        </div>
        {build && !tiny && <div className="phone-cluster">
          <button title="Undo" aria-label="Undo" disabled={!t.canUndo} onClick={() => t.onHistory('undo')}><Undo2 /></button>
          {!short && <button title="Redo" aria-label="Redo" disabled={!t.canRedo} onClick={() => t.onHistory('redo')}><Redo2 /></button>}
        </div>}
        {!build && !!total && <button className="phone-key" aria-label="Goal progress" onClick={brief}>
          <strong>{satisfied}/{total}</strong>Goals
        </button>}
        <div className="phone-play-group">
          {build && <button className="phone-key" aria-pressed={zoomed} onClick={onZoom}>
            {zoomed ? <><Scan />Fit</> : <><ZoomIn />Zoom</>}
          </button>}
          <button className="phone-key phone-primary phone-play" title={build ? 'Run contraption (Space)' : playLabel}
            disabled={build && !t.physicsReady} onClick={build ? t.onPlay : t.onTogglePause}>
            {running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}{playLabel}
          </button>
        </div>
      </div>

      <div className="phone-right" onPointerDown={dismissIntro}>
        <PhoneParts {...tray} active={showParts} sandbox={t.isSandbox} height={height} selected={interaction.kind === 'place' ? interaction : undefined}
          caption={level ? num + ' · ' + title : undefined} />
        {!build ? <>
          <div className="phone-cluster">
            <button aria-label="Change speed" onClick={t.onCycleSpeed}><strong>{t.simSpeed}×</strong>Speed</button>
            {level && <AutoReset transport={t} countdown={countdown} />}
          </div>
          <button className="phone-key" title="Stop & Reset (R)" onClick={t.onReset}><RotateCcw />Reset</button>
        </> : linking ? <PhoneConnections {...connections} type={linking} starting={!draft} portsFor={tray.portsFor} onCancel={onDone} />
          : line ? <>
            <button className="phone-key" onClick={onDone}><Check />Done</button>
            <button className="phone-key phone-danger" aria-label={'Disconnect ' + linkTools[line.type].name}
              onClick={() => onRemove(line)}><Link2Off />Unlink</button>
          </> : selected && <PhoneEditor key={selected.part.id} actions={selected} height={height} onDone={onDone} detail={detail} />}
      </div>

      {caption && <button className="phone-caption" onClick={action} data-link-type={linking}>
        <b>{label}</b><span>{message}</span><Icon />
      </button>}
      {failure ? <div role="alert" className="phone-notice phone-danger">{failure}</div>
        : toast ? <div key={toast} role="status" className="phone-notice">{toast}</div>
        : !caption && (interaction.kind === 'linkStart' || draft?.fromTray) ?
          <div key={interaction.kind} role="status" className="phone-notice phone-intro">{linkMessage}</div>
        : !caption && intro && build && !selected && !linking && level &&
          <div className="phone-notice phone-intro">{level.goalDescription}</div>}

      {sheet === 'menu' && <WorkshopMenu transport={t} open={open} close={close} showUndo={tiny} />}
      {sheet === 'sound' && <PhoneDialog title="Sound" onClose={close}>
        <AudioControls inline />
      </PhoneDialog>}
      {sheet === 'goal' && level && <PhoneDialog title={title} caption={custom
        ? (t.playtest ? 'Playtest' : 'Shared puzzle') : `Level ${num} · Code ${LEVEL_CODES[level.id]}`} onClose={close}>
        <p>{level.goalDescription}</p>
        {progress && <p>{progress}</p>}
        {detail && <p>{detail}</p>}
        {hint && <p className="phone-hint" role="status"><Lightbulb />{hint}</p>}
        {t.hintControl && <button className="phone-primary" onClick={t.hintControl.advance}>
          <Lightbulb />{t.hintControl.label}
        </button>}
      </PhoneDialog>}
      {sheet === 'info' && selected && <PhoneDialog title={PART_CATALOG[selected.part.type].name} onClose={close}>
        <p>{partDescription(PART_CATALOG[selected.part.type], selected.ports.wire)}</p><p>{detail}</p>
      </PhoneDialog>}
      {sheet === 'examples' && <PhoneDialog title="Try a machine" caption="Sandbox" onClose={close}>
        {t.canClearBoard && <p>Choosing a machine replaces this build. Undo restores it.</p>}
        <div className="phone-grid" role="region" aria-label="Example machines">
          {SANDBOX_EXAMPLES.map(example => (
            <button key={example.name} onClick={() => { close(); onExample(example); }}>
              <PartThumbnail type={example.icon} size={64} /><span>{example.name}</span>
            </button>
          ))}
        </div>
      </PhoneDialog>}
    </>
  );
}

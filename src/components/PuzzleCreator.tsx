import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Copy, Flag, Lock, PackageOpen, Play, Puzzle, ShieldCheck, X } from 'lucide-react';
import { BOARD_HEIGHT, BOARD_WIDTH, type LevelDefinition, type PartInstance } from '../types/game';
import { CREATOR_KEY } from '../gameStorage';
import { availablePorts } from '../engine/connectors';
import { checkPuzzle } from '../engine/checkPuzzle';
import { hitTestPart } from '../engine/geometry';
import { computeLasers } from '../engine/laser';
import { trayName } from '../engine/inventory';
import { createPuzzle, goalChoices, hintLimit, puzzleIssue, titleLimit, type GoalKind, type PuzzleDraft } from '../engine/puzzle';
import { puzzleLink } from '../engine/puzzleLink';
import type { PhysicsSimulation } from '../engine/simulation';
import { drawPuzzleMarker } from '../renderer/puzzleMarkers';
import { renderScene } from '../renderer/sceneRenderer';
import { subscribeSpriteLoad } from '../renderer/spriteAtlas';
import { PartThumbnail } from './PartThumbnail';
import { previewParts } from './useWorkshopLoop';
import type { WorkshopBuild } from './useWorkshopPointer';
import './PuzzleCreator.css';

interface CreatorProps {
  board: WorkshopBuild;
  simulation?: typeof PhysicsSimulation;
  onTest: (level: LevelDefinition) => void;
  onClose: () => void;
}

function initialDraft(parts: PartInstance[]): PuzzleDraft {
  const goals = new Map<string, GoalKind>();
  try {
    const saved = JSON.parse(localStorage.getItem(CREATOR_KEY) ?? 'null');
    if (typeof saved?.title === 'string' && typeof saved.hint === 'string' && Array.isArray(saved.parts)) {
      // Older drafts mixed placement and goals in "role". Only restore eligible goals.
      type SavedPart = { id: string; type: string; goal?: string; role?: string };
      const byId = new Map<string, SavedPart>(saved.parts.map((p: SavedPart) => [p.id, p]));
      let matched = false;
      for (const part of parts) {
        const prev = byId.get(part.id);
        if (prev?.type !== part.type) continue;
        matched = true;
        const choice = goalChoices(part).find(([kind]) => kind === (prev.goal ?? prev.role));
        if (choice) goals.set(part.id, choice[0]);
      }
      if (matched) return { title: saved.title.slice(0, titleLimit), hint: saved.hint.slice(0, hintLimit), goals };
    }
  } catch {
    // The creator is usable without browser storage.
  }
  const first = parts.find(p => p.locked && ['basket', 'bell', 'mouse_hole'].includes(p.type));
  if (first) goals.set(first.id, goalChoices(first)[0][0]);
  return { title: '', hint: '', goals };
}

function MachinePreview({ board, goals, focus, onPick }: {
  board: WorkshopBuild; goals: PuzzleDraft['goals']; focus?: string; onPick: (part: PartInstance) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    const parts = previewParts(board.parts, board.links);
    const lasers = computeLasers(parts, true, board.links).segments;
    function paint() {
      renderScene(ctx, {
        parts, links: board.links, portsFor: availablePorts, connectionHints: false, lasers, ghostTrails: [], showBallTrails: false, celebration: null,
        mode: 'build', selectedId: null, draggingId: null, rotating: false, overlapPoint: null,
        linkDraft: null, timeSec: 0,
      });
      let number = 0;
      for (const part of board.parts) {
        const mark = !part.locked ? '+' : goals.has(part.id) ? String(++number) : '';
        if (mark || part.id === focus) drawPuzzleMarker(ctx, part, mark, part.id === focus);
      }
    }
    paint();
    return subscribeSpriteLoad(paint);
  }, [board, goals, focus]);

  return <canvas className="creator-preview" ref={ref} width={BOARD_WIDTH} height={BOARD_HEIGHT}
    aria-label="Solution preview" onClick={event => {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width * BOARD_WIDTH;
      const y = (event.clientY - rect.top) / rect.height * BOARD_HEIGHT;
      const part = [...board.parts].reverse().find(p => hitTestPart(x, y, p, 12));
      if (part) onPick(part);
    }} />;
}

export function PuzzleCreator({ board, simulation, onTest, onClose }: CreatorProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const linkField = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const [draft, setDraft] = useState(() => initialDraft(board.parts));
  const [focus, setFocus] = useState<string>();
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ level: LevelDefinition; url: string }>();
  const [copy, setCopy] = useState<'ready' | 'copied' | 'manual'>('ready');
  const { parts } = board;
  const { title, hint, goals } = draft;
  const issue = puzzleIssue(parts, draft);
  const tray = parts.filter(p => !p.locked);
  const targets = parts.filter(p => goals.has(p.id));

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => {
      request.current?.abort();
      element.close();
    };
  }, []);

  useEffect(() => {
    if (!parts.length) return;
    try {
      localStorage.setItem(CREATOR_KEY, JSON.stringify({ title, hint,
        parts: parts.map(({ id, type }) => ({ id, type, goal: goals.get(id) })),
      }));
    } catch {
      // Sharing and playtesting still work if storage is unavailable.
    }
  }, [parts, title, hint, goals]);

  function update(change: Partial<PuzzleDraft>) {
    request.current?.abort();
    setChecking(false);
    setResult(undefined);
    setCopy('ready');
    setError('');
    setDraft({ ...draft, ...change });
  }

  function assign(part: PartInstance, goal: GoalKind | '') {
    setFocus(part.id);
    const next = new Map(goals);
    if (goal) next.set(part.id, goal);
    else next.delete(part.id);
    update({ goals: next });
  }

  async function check() {
    if (!simulation || issue || checking) return;
    const controller = new AbortController();
    request.current = controller;
    setChecking(true);
    setError('');
    try {
      const puzzle = createPuzzle(board, draft);
      await checkPuzzle(simulation, puzzle, controller.signal);
      const url = await puzzleLink(puzzle.data, location.href);
      if (!controller.signal.aborted) setResult({ level: puzzle.level, url });
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not check the puzzle.');
    } finally {
      if (!controller.signal.aborted) setChecking(false);
    }
  }

  async function copyLink() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.url);
      setCopy('copied');
    } catch {
      linkField.current?.select();
      setCopy('manual');
    }
  }

  return <dialog className="puzzle-creator" aria-labelledby="creator-heading" ref={dialog} onCancel={onClose}
    onKeyDown={event => event.stopPropagation()}>
    <header>
      <Puzzle aria-hidden="true" />
      <h2 id="creator-heading">Puzzle creator</h2>
      <button onClick={onClose} aria-label="Back to sandbox" title="Back to sandbox"><X /></button>
    </header>
    {!parts.length ? <div className="creator-empty">
      <h3>Start with a working machine</h3>
      <p>Build one in Sandbox or try Wind power. Lock the pieces that should start on the puzzle board.</p>
      <button className="creator-primary" onClick={onClose}>Build a machine</button>
    </div> : <>
      <div className="creator-body">
        <section className="creator-machine">
          <div className="creator-counts">
            <span><PackageOpen />{tray.length} in tray</span>
            <span><Flag />{targets.length} {targets.length === 1 ? 'goal' : 'goals'}</span>
          </div>
          <MachinePreview board={board} goals={goals} focus={focus} onPick={part => {
            setFocus(part.id);
            dialog.current?.querySelectorAll('.creator-row')[parts.indexOf(part)]?.scrollIntoView({ block: 'nearest' });
          }} />
          <p>Pieces marked + go in the player’s tray. To keep a piece on the board, select it in Sandbox and tap the padlock.</p>
          <label>Puzzle title
            <input maxLength={titleLimit} value={title} placeholder="Puzzle name"
              onChange={event => update({ title: event.target.value })} />
          </label>
          <label>Hint <small>(optional)</small>
            <input maxLength={hintLimit} value={hint} placeholder="Add a clue"
              onChange={event => update({ hint: event.target.value })} />
          </label>
        </section>
        <section className="creator-parts">
          <h3>Parts &amp; goals</h3>
          <p>Choose goals for locked pieces. Players must meet all goals together.</p>
          <div className="creator-list" onMouseLeave={() => setFocus(undefined)}>
            {parts.map(part => {
              const name = trayName(part);
              const same = parts.filter(p => p.type === part.type);
              const label = same.length === 1 ? name : name + ' ' + (same.indexOf(part) + 1);
              const choices = goalChoices(part);
              const target = targets.indexOf(part);
              return <div key={part.id} className="creator-row" data-focus={part.id === focus}
                data-role={!part.locked ? 'tray' : target >= 0 ? 'goal' : 'fixed'} onMouseEnter={() => setFocus(part.id)}>
                <PartThumbnail type={part.type} size={64} initiallyPowered={part.props?.initiallyPowered} />
                <span>{label}{target >= 0 && <b aria-hidden="true">{target + 1}</b>}</span>
                {choices.length ? <select aria-label={label} value={goals.get(part.id) ?? ''} onFocus={() => setFocus(part.id)}
                  onChange={e => assign(part, e.target.value as GoalKind | '')}>
                  <option value="">No goal</option>
                  {choices.map(([kind, text]) => <option key={kind} value={kind}>{text}</option>)}
                </select> : <span className="creator-placement">
                  {part.locked ? <><Lock size={15} />On board</> : <><PackageOpen size={15} />In tray</>}
                </span>}
              </div>;
            })}
          </div>
        </section>
      </div>
      <footer>
        {result ? <>
          <div className="creator-share">
            <label htmlFor="puzzle-url" role="status">{copy === 'manual' ? 'Select and copy the link below.' : 'Puzzle checked. The link leaves out your solution.'}</label>
            <input id="puzzle-url" aria-label="Puzzle link" ref={linkField} readOnly value={result.url} onFocus={e => e.target.select()} />
          </div>
          <button onClick={() => onTest(result.level)}><Play />Playtest</button>
          <button className="creator-primary" onClick={copyLink}>{copy === 'copied' ? <><Check />Copied</> : <><Copy />Copy link</>}</button>
        </> : <>
          <p role={error ? 'alert' : 'status'}>{error || issue || (checking ? 'Checking both builds…' :
            'Check that your solution works and the starting board needs help.')}</p>
          <button className="creator-primary" disabled={!!issue || !simulation || checking} onClick={check}>
            <ShieldCheck />{checking ? 'Checking…' : 'Check puzzle'}
          </button>
        </>}
      </footer>
    </>}
  </dialog>;
}

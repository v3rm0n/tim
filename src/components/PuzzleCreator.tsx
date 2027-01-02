import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Copy, Flag, PackageOpen, Play, Puzzle, ShieldCheck, X } from 'lucide-react';
import { BOARD_HEIGHT, BOARD_WIDTH, type LevelDefinition, type PartInstance } from '../types/game';
import { CREATOR_KEY } from '../gameStorage';
import { availablePorts } from '../engine/connectors';
import { checkPuzzle } from '../engine/checkPuzzle';
import { hitTestPart } from '../engine/geometry';
import { computeLasers } from '../engine/laser';
import { trayName } from '../engine/inventory';
import { createPuzzle, goalChoices, hintLimit, puzzleIssue, titleLimit, type PartRole, type PuzzleDraft } from '../engine/puzzle';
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
  const roles = new Map<string, PartRole>();
  try {
    const saved = JSON.parse(localStorage.getItem(CREATOR_KEY) ?? 'null');
    if (typeof saved?.title === 'string' && typeof saved.hint === 'string' && Array.isArray(saved.parts)) {
      const byId = new Map<string, { type: string; role: PartRole }>(saved.parts.map((p: PartInstance) => [p.id, p]));
      for (const p of parts) {
        const prev = byId.get(p.id);
        if (prev?.type === p.type && (prev.role === 'fixed' || prev.role === 'tray' ||
          goalChoices(p.type).some(([kind]) => kind === prev.role))) roles.set(p.id, prev.role);
      }
      if (roles.size) return { title: saved.title.slice(0, titleLimit), hint: saved.hint.slice(0, hintLimit), roles };
    }
  } catch {
    // The creator is usable without browser storage.
  }
  const first = parts.find(p => ['basket', 'bell', 'mouse_hole'].includes(p.type));
  if (first) roles.set(first.id, goalChoices(first.type)[0][0]);
  return { title: '', hint: '', roles };
}

function MachinePreview({ board, roles, focus, onPick }: {
  board: WorkshopBuild; roles: PuzzleDraft['roles']; focus?: string; onPick: (part: PartInstance) => void;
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
        const role = roles.get(part.id) ?? 'fixed';
        const mark = role === 'fixed' ? '' : role === 'tray' ? '+' : String(++number);
        if (mark || part.id === focus) drawPuzzleMarker(ctx, part, mark, part.id === focus);
      }
    }
    paint();
    return subscribeSpriteLoad(paint);
  }, [board, roles, focus]);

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
  const { title, hint, roles } = draft;
  const issue = puzzleIssue(parts, draft);
  const tray = parts.filter(p => roles.get(p.id) === 'tray');
  const targets = parts.filter(p => !['fixed', 'tray'].includes(roles.get(p.id) ?? 'fixed'));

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
        parts: parts.map(({ id, type }) => ({ id, type, role: roles.get(id) ?? 'fixed' })),
      }));
    } catch {
      // Sharing and playtesting still work if storage is unavailable.
    }
  }, [parts, title, hint, roles]);

  function update(change: Partial<PuzzleDraft>) {
    request.current?.abort();
    setChecking(false);
    setResult(undefined);
    setCopy('ready');
    setError('');
    setDraft({ ...draft, ...change });
  }

  function assign(part: PartInstance, role: PartRole) {
    setFocus(part.id);
    update({ roles: new Map(roles).set(part.id, role) });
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
      <p>Build one in the sandbox or try an example like Wind power. Then come back to choose the missing pieces and goals.</p>
      <button className="creator-primary" onClick={onClose}>Build a machine</button>
    </div> : <>
      <div className="creator-body">
        <section className="creator-machine">
          <div className="creator-counts">
            <span><PackageOpen />{tray.length} in tray</span>
            <span><Flag />{targets.length} {targets.length === 1 ? 'goal' : 'goals'}</span>
          </div>
          <MachinePreview board={board} roles={roles} focus={focus} onPick={part => {
            const role = roles.get(part.id);
            if (!role || role === 'fixed' || role === 'tray') assign(part, role === 'tray' ? 'fixed' : 'tray');
            else setFocus(part.id);
            dialog.current?.querySelectorAll('.creator-row')[parts.indexOf(part)]?.scrollIntoView({ block: 'nearest' });
          }} />
          <p>Tap pieces to move them to the tray. Players reconnect their wires, belts and ropes.</p>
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
          <p>Choose a goal from a part’s menu. All goals must be met together.</p>
          <div className="creator-list" onMouseLeave={() => setFocus(undefined)}>
            {parts.map(part => {
              const role = roles.get(part.id) ?? 'fixed';
              const name = trayName(part);
              const same = parts.filter(p => p.type === part.type);
              const label = same.length === 1 ? name : name + ' ' + (same.indexOf(part) + 1);
              const choices = goalChoices(part.type);
              const target = targets.indexOf(part);
              return <label key={part.id} className="creator-row" data-focus={part.id === focus}
                data-role={target >= 0 ? 'goal' : role} onMouseEnter={() => setFocus(part.id)}>
                <PartThumbnail type={part.type} size={64} initiallyPowered={part.props?.initiallyPowered} />
                <span>{label}{target >= 0 && <b aria-hidden="true">{target + 1}</b>}</span>
                <select aria-label={label} value={role} onFocus={() => setFocus(part.id)}
                  onChange={e => assign(part, e.target.value as PartRole)}>
                  <option value="fixed">Fixed</option>
                  <option value="tray">In tray</option>
                  {!!choices.length && <optgroup label="Goal">
                    {choices.map(([kind, text]) => <option key={kind} value={kind}>{text}</option>)}
                  </optgroup>}
                </select>
              </label>;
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

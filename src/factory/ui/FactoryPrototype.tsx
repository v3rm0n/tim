import { type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Maximize, Pause, Play, RotateCcw, StepForward, Wrench } from 'lucide-react';
import { initRapier } from '../../engine/simulation';
import type { FactorySimulation, FactorySnapshot } from '../factorySimulation';
import {
  GEODE_CRUSHER_CHIMNEY,
  MAG_SORTER_POCKET,
  MAG_SORTER_BENCH,
  MILESTONE_0_WALL,
  RUBBER_KILN_BENCH,
  STALL_SAFE_SORTER_BENCH,
} from '../presets';
import {
  balances,
  CHASSIS,
  SUB_STEP,
  type WallConveyor,
  type Point,
  type Box,
  type FailureProfile,
  FIXED_DT,
  type CabinetBlueprint,
  type FactoryWall,
} from '../types';
import { isExit, isIntake } from '../chassisGeometry';
import { runBenchFailureProfile, runBrassCertification, runGoldCertification } from '../certification';
import { fitView, paintFactory, type Camera } from './factoryRenderer';
import { CabinetWorkbench, type WorkbenchCertResult } from './CabinetWorkbench';
import { ExactReplayRecorder } from '../replay';
import { MILESTONE_0_PLAYABLE_WALL, ScenarioTracker, SLOT_ANCHORS } from '../scenario';
import {
  createInitialLibrary,
  publishVersion,
  previewRetrofit,
  executeRetrofit,
  STARTING_STOCK,
  canAfford,
  applyCostDelta,
  type BlueprintCertSummary,
  type BlueprintVersion,
  type InstalledVersions,
  type WorkshopStock,
} from '../blueprints';
import { FACTORY_LEVELS, evaluateLevelProgress, levelWall } from '../levels';
import {
  createCustomFamily,
  createEmptyBlueprint,
  loadCampaignSave,
  resetCampaignSave,
  saveCampaignSave,
  type FactoryCampaignSave,
} from '../storage';
import './FactoryPrototype.css';

const chassisNames = {
  pocket_6x6: 'Pocket 6×6',
  bench_10x6: 'Bench 10×6',
  chimney_6x12: 'Chimney 6×12',
  grand_12x10: 'Grand 12×10',
};
const numberLabel = (id: number) => String(id).padStart(2, '0');

function bench(blueprint: CabinetBlueprint, intervalTicks = 60): FactoryWall {
  return {
    cabinets: [{ id: 'bench', x: 0, y: 0, blueprint }],
    spawners: [{ cabinetId: 'bench', intervalTicks }],
  };
}
const presets = [
  { name: 'Milestone 0 Scenario', wall: MILESTONE_0_PLAYABLE_WALL },
  { name: '4-Cabinet Wall', wall: MILESTONE_0_WALL },
  { name: 'Stall-Safe Bench', wall: bench(STALL_SAFE_SORTER_BENCH) },
  { name: 'Pocket 6×6 Sorter', wall: bench(MAG_SORTER_POCKET) },
  { name: 'Chimney Crusher', wall: bench(GEODE_CRUSHER_CHIMNEY, 120) },
  { name: 'Rubber Kiln', wall: bench(RUBBER_KILN_BENCH) },
];
type Cabinet = FactorySnapshot['cabinets'][number];
type Props = { onBack: () => void };

export default function FactoryPrototype({ onBack }: Props) {
  const [campaign, setCampaign] = useState(loadCampaignSave);
  const [preset, setPreset] = useState<number | undefined>();
  const [level, setLevel] = useState(
    () => FACTORY_LEVELS.find((l) => !campaign.completedLevelIds.includes(l.id)) ?? FACTORY_LEVELS[0],
  );
  const [storageFailed, setStorageFailed] = useState(false);
  function persist() {
    setStorageFailed(!saveCampaignSave(campaign));
  }
  const [generation, reset] = useState(0);
  const [simulation, setSimulation] = useState<ExactReplayRecorder>();
  const [fast, setFast] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let disposed = false,
      sim: ExactReplayRecorder | undefined;
    void initRapier()
      .then(() => {
        if (disposed) return;
        // Apply the wall schedule in the viewer so manual overrides persist.
        if (preset === undefined) {
          const layout = campaign.levelLayouts[level.id];
          const cabinets = (layout?.cabinets ?? []).map(({ id, x, y, familyId, version }) => ({
            id,
            x,
            y,
            blueprint: campaign.library[familyId][version - 1].blueprint,
          }));
          sim = new ExactReplayRecorder(levelWall(level, { ...layout, cabinets }));
        } else sim = new ExactReplayRecorder({ ...presets[preset].wall, closures: [] });
        setSimulation(sim);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      sim?.destroy();
    };
  }, [preset, generation, campaign, level]);
  if (!simulation)
    return (
      <main className="game-shell">
        <button className="frosted-pill" onClick={onBack}>
          {failed ? 'Factory unavailable · Back to Menu' : 'Opening Factory Lab…'}
        </button>
      </main>
    );
  return (
    <Workshop
      recorder={simulation}
      fast={fast}
      setFast={setFast}
      preset={preset}
      onBack={onBack}
      campaign={campaign}
      level={preset === undefined ? level : undefined}
      persist={persist}
      storageFailed={storageFailed}
      resetProgress={() => {
        setSimulation(undefined);
        setStorageFailed(false);
        setCampaign(resetCampaignSave());
        setLevel(FACTORY_LEVELS[0]);
      }}
      restart={(index, nextLevel) => {
        if (nextLevel) setLevel(nextLevel);
        setSimulation(undefined);
        setPreset(index);
        reset((g) => g + 1);
      }}
    />
  );
}

function Workshop({
  recorder,
  fast,
  setFast,
  preset,
  campaign,
  level,
  persist,
  storageFailed,
  resetProgress,
  onBack,
  restart,
}: Props & {
  recorder: ExactReplayRecorder;
  fast: boolean;
  setFast: (value: boolean) => void;
  preset?: number;
  campaign: FactoryCampaignSave;
  level?: (typeof FACTORY_LEVELS)[number];
  persist: () => void;
  storageFailed: boolean;
  resetProgress: () => void;
  restart: (index?: number, level?: (typeof FACTORY_LEVELS)[number]) => void;
}) {
  const sim = recorder.simulation;
  const [session] = useState(() => new LabSession(preset, fast, campaign, level?.id));
  const { library, installed, stock, tracker } = session;
  const [libraryOpen, setLibraryOpen] = useState(!!level);
  const [hint, setHint] = useState(false);
  const [chassis, setChassis] = useState<keyof typeof CHASSIS>('pocket_6x6');
  const [completion, setCompletion] = useState<'pending' | 'open' | 'dismissed'>('pending');
  const moving = useRef<Cabinet | undefined>(undefined);
  const [tool, setTool] = useState<'ramp' | 'conveyor' | BlueprintVersion>();
  const [editing, setEditing] = useState<{
    version?: BlueprintVersion;
    blueprint: CabinetBlueprint;
    profile?: FailureProfile;
  }>();
  const [target, setTarget] = useState<BlueprintVersion>();
  const resume = useRef(false);
  const pointer = useRef<Point | undefined>(undefined);
  const origin = useRef<Point | undefined>(undefined);
  const [snapshot, show] = useState(() => sim.getSnapshot());
  const [selected, select] = useState(0);
  const cabinet = snapshot.cabinets[selected] ?? snapshot.cabinets[0];
  const [playing, play] = useState(!level);
  const [speed, setSpeed] = useState(1);
  const [auto, setAuto] = useState(true);
  const [lastDrain, setLastDrain] = useState<string>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<Camera | null>(null);
  const drag = useRef<{ x: number; y: number; start: Camera } | null>(null);
  const schedule = preset === undefined ? undefined : presets[preset].wall.closures?.[0];
  const frame = useRef(snapshot);

  function refresh() {
    frame.current = recorder.simulation.getSnapshot();
    if (tracker && frame.current.tick === recorder.latestTick)
      session.history.set(frame.current.tick, { status: tracker.status(), stock: { ...stock } });
    show(frame.current);
  }
  function saveLayout() {
    refresh();
    if (!level) return;
    const { cabinets, ramps, conveyors } = frame.current;
    campaign.levelLayouts[level.id] = {
      cabinets: cabinets.map(({ id, x, y }) => {
        const { familyId, version } = installed[id];
        return { id, x, y, familyId, version };
      }),
      ramps,
      conveyors,
    };
    persist();
  }
  function loadLayout(reference: boolean) {
    if (!level) return;
    if (reference) {
      const { cabinets, ramps, conveyors } = level.referenceSolution;
      campaign.levelLayouts[level.id] = {
        cabinets: cabinets.map(({ id, x, y, familyId, version }) => ({ id, x, y, familyId, version })),
        ramps,
        conveyors,
      };
    } else delete campaign.levelLayouts[level.id];
    persist();
    restart();
  }
  function seek(tick: number) {
    play(false);
    setTool(undefined);
    cancelDrag();
    recorder.seek(Math.max(recorder.oldestTick, tick));
    refresh();
    if (!frame.current.cabinets[selected]) select(0);
    setLastDrain(undefined);
  }
  function edit(version?: BlueprintVersion, id?: string) {
    resume.current = playing;
    play(false);
    setTool(undefined);
    refresh();
    setEditing({
      version,
      blueprint: version?.blueprint ?? createEmptyBlueprint(chassis, 'Custom Box'),
      profile: id ? recorder.simulation.captureFailureProfile(id) : undefined,
    });
  }
  function close() {
    setEditing(undefined);
    setTarget(undefined);
    play(resume.current);
    refresh();
  }
  function save(bp: CabinetBlueprint, certs: WorkbenchCertResult) {
    const seals = {
      brass: summary(certs.brass),
      gold: summary(certs.gold),
    };
    const version = editing?.version
      ? publishVersion(library, editing.version.familyId, bp, seals)
      : createCustomFamily(library, bp.name, bp, seals);
    if (level) persist();
    setEditing(undefined);
    if (previewRetrofit(frame.current, installed, version).cabinets.length) setTarget(version);
    else close();
  }
  const advance = useCallback(
    (tick: number) => {
      if (tick < recorder.latestTick) return void recorder.step();
      if (auto && schedule) {
        const closed = tick % schedule.period >= schedule.period - schedule.duration;
        const c = frame.current.cabinets.find((c) => c.id === schedule.cabinetId);
        if (c?.shutters[schedule.portId] !== closed)
          recorder.command({
            cmd: 'shutter',
            cabinetId: schedule.cabinetId,
            portId: schedule.portId,
            closed,
          });
      }
      if (tracker) {
        const status = tracker.step(recorder, stock);
        session.history.set(tick + 1, { status, stock: { ...stock } });
        session.history.delete(recorder.oldestTick - 1);
      } else recorder.step();
    },
    [auto, schedule, recorder, session, stock, tracker],
  );

  useEffect(() => {
    const board = canvas.current!;
    const observer = new ResizeObserver(() => {
      camera.current = fitView(board, frame.current);
    });
    observer.observe(board);
    function zoom(event: WheelEvent) {
      event.preventDefault();
      const view = camera.current;
      if (!view) return;
      const base = fitView(board, frame.current).scale;
      const scale = Math.min(base * 7, Math.max(base * 0.48, view.scale * Math.exp(-event.deltaY * 0.0015)));
      const x = event.offsetX,
        y = event.offsetY;
      camera.current = {
        scale,
        x: x - ((x - view.x) * scale) / view.scale,
        y: y - ((y - view.y) * scale) / view.scale,
      };
    }
    board.addEventListener('wheel', zoom, { passive: false });
    return () => {
      observer.disconnect();
      board.removeEventListener('wheel', zoom);
    };
  }, []);

  useEffect(() => {
    const board = canvas.current!;
    let raf = 0,
      last = performance.now(),
      elapsed = 0,
      displayed = 0;
    let painted: FactorySnapshot | undefined;
    let lastCamera: Camera | undefined;
    let lastPointer: Point | undefined;
    function animate(now: number) {
      if (playing) {
        elapsed += (Math.min(100, now - last) * speed) / 1000;
        let tick = frame.current.tick;
        while (elapsed >= FIXED_DT) {
          advance(tick++);
          elapsed -= FIXED_DT;
        }
        if (tick !== frame.current.tick) frame.current = recorder.simulation.getSnapshot();
        if (now - displayed >= 80) {
          show(frame.current);
          displayed = now;
        }
      }
      last = now;
      camera.current ??= fitView(board, frame.current);
      if (frame.current !== painted || camera.current !== lastCamera || pointer.current !== lastPointer) {
        lastPointer = pointer.current;
        const preview =
          moving.current && lastPointer && origin.current
            ? movePreview(frame.current, moving.current, origin.current, lastPointer)
            : tool === 'conveyor'
              ? { conveyor: makeConveyor(frame.current, origin.current, lastPointer) }
              : tool === 'ramp'
                ? { ramp: makeRamp(frame.current, origin.current, lastPointer) }
                : tool
                  ? placement(frame.current, tool, !!tracker, lastPointer)
                  : undefined;
        paintFactory(board, frame.current, camera.current, cabinet?.id, preview);
        painted = frame.current;
        lastCamera = camera.current;
      }
      raf = requestAnimationFrame(animate);
    }
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [recorder, playing, speed, cabinet?.id, advance, tool, tracker]);

  const s = snapshot;
  const past = s.tick < recorder.latestTick && !playing;
  const progress = level && evaluateLevelProgress(level, s);
  useEffect(() => {
    if (!level || !progress?.completed || completion !== 'pending' || past || editing || target) return;
    if (!campaign.completedLevelIds.includes(level.id)) {
      campaign.completedLevelIds.push(level.id);
      persist();
    }
    play(false);
    setCompletion('open');
  }, [level, progress?.completed, completion, past, editing, target, campaign, persist]);
  const historical = session.history.get(s.tick);
  const status = historical?.status ?? tracker?.status();
  const shownStock = s.tick < recorder.latestTick && historical ? historical.stock : stock;
  function position(e: PointerEvent<HTMLCanvasElement>) {
    const view = camera.current!;
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - view.x) / view.scale,
      y: (e.clientY - rect.top - view.y) / view.scale,
    };
  }
  function cancelDrag() {
    moving.current = undefined;
    drag.current = null;
    origin.current = pointer.current = undefined;
  }
  function finish(e: PointerEvent<HTMLCanvasElement>) {
    const d = drag.current,
      start = origin.current,
      body = moving.current;
    cancelDrag();
    if (!d || !camera.current) return;
    const point = position(e);
    const wall = frame.current;
    if (body && start && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) {
      const g = movePreview(wall, body, start, point).ghost;
      if (g?.valid && (g.x !== body.x || g.y !== body.y)) {
        recorder.command({ cmd: 'move_cabinet', cabinetId: body.id, x: g.x, y: g.y });
        saveLayout();
      }
      return;
    }
    if (tool === 'conveyor') {
      const conveyor = makeConveyor(wall, start, point);
      if (conveyor) {
        recorder.command({ cmd: 'add_conveyor', conveyor });
        saveLayout();
      }
      return;
    }
    if (tool === 'ramp') {
      const ramp = makeRamp(wall, start, point);
      if (ramp) {
        recorder.command({ cmd: 'add_ramp', ramp });
        saveLayout();
      }
      return;
    }
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return;
    if (tool) {
      const ghost = placement(wall, tool, !!tracker, point).ghost;
      if (!ghost?.valid) return;
      const next = { ...stock };
      if (!level && !applyCostDelta(next, tool.stampCost)) return;
      const { id, x, y } = ghost;
      recorder.command({ cmd: 'add_cabinet', cabinet: { id, x, y, blueprint: tool.blueprint } });
      Object.assign(stock, next);
      installed[id] = tool;
      select(wall.cabinets.length);
      setTool(undefined);
      setLibraryOpen(false);
      saveLayout();
      return;
    }
    const index = wall.cabinets.findIndex((c) => inside(point, c, 24));
    if (index >= 0) {
      select(index);
      setLibraryOpen(false);
    }
  }
  const stats = (
    <div className="factory-stats">
      <b>{s.actualRPM.toFixed(1)} RPM</b>
      <span title="Active + Tray + Reserved / Max">
        {s.activeItemCount} + {s.recoveryTray.length} + {s.reservedSlots} / {s.maxActiveItems}
      </span>
    </div>
  );
  return (
    <>
      <main className="factory-lab" inert={!!editing}>
        <header className="frosted-pill">
          <button onClick={onBack} aria-label="Back to Menu" title="Back to Menu">
            <ArrowLeft /> Menu
          </button>
          <nav className="level-strip" aria-label="Campaign levels">
            <b>Levels</b>
            {FACTORY_LEVELS.map((l) => (
              <button
                key={l.id}
                title={l.title}
                aria-label={'Level ' + numberLabel(l.id)}
                aria-pressed={level === l}
                onClick={() => restart(undefined, l)}
              >
                {numberLabel(l.id)}
                {campaign.completedLevelIds.includes(l.id) && ' ✓'}
              </button>
            ))}
          </nav>
          <select
            aria-label="Factory preset"
            value={preset ?? ''}
            onChange={(e) => restart(Number(e.target.value))}
          >
            <option value="" disabled>
              Freeplay / Lab
            </option>
            {presets.map(({ name }, i) => (
              <option value={i} key={name}>
                {name}
              </option>
            ))}
          </select>
          <div className="factory-controls">
            <button
              className="primary"
              onClick={() => {
                if (past) seek(recorder.latestTick);
                play(!playing);
                refresh();
              }}
              aria-label={playing ? 'Pause' : 'Play'}
              title={playing ? 'Pause' : 'Play'}
            >
              {playing ? <Pause /> : <Play />}
              {level && (playing ? 'Pause' : 'Play')}
            </button>
            <button
              aria-label="Step"
              title="Pause and step one tick"
              onClick={() => {
                play(false);
                advance(frame.current.tick);
                refresh();
              }}
            >
              <StepForward />
            </button>
            <select aria-label="Speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
              {[1, 2, 4].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
            <button aria-label="Reset" title="Reset" onClick={() => restart(preset)}>
              <RotateCcw />
            </button>
            <button onClick={() => (camera.current = null)} aria-label="Fit View">
              <Maximize /> Fit
            </button>
          </div>
          {tracker && (
            <button aria-pressed={fast} title="Applies on reset" onClick={() => setFast(!fast)}>
              Fast Timing{fast !== session.fast ? ' · on reset' : ''}
            </button>
          )}
          <button aria-pressed={!tool} onClick={() => setTool(undefined)}>
            {level ? 'Select / Move' : 'Select / Pan'}
          </button>
          <button
            disabled={past}
            aria-pressed={tool === 'ramp'}
            onClick={() => setTool(tool === 'ramp' ? undefined : 'ramp')}
          >
            Add Ramp
          </button>

          <button
            disabled={past}
            aria-pressed={tool === 'conveyor'}
            onClick={() => setTool(tool === 'conveyor' ? undefined : 'conveyor')}
          >
            Add Conveyor
          </button>

          {level && (
            <button
              disabled={past || !(s.cabinets.length || s.ramps.length || s.conveyors.length)}
              onClick={() => loadLayout(false)}
            >
              Clear Board
            </button>
          )}
          {!level && stats}
        </header>
        {level && progress && (
          <div className="lab-hud campaign-goal frosted-pill">
            <div>
              <h3>
                Level {numberLabel(level.id)} · {level.title}
              </h3>
              {level.subtitle}
            </div>
            <div className="orders">
              {!playing && !past && <b className="build-tag">Build</b>}
              {progress.outputs.map((o) => (
                <b key={o.id} className={o.wrongCount ? 'wrong' : o.met ? 'met' : ''}>
                  {o.label} {o.count}/{o.target}
                  {o.wrongCount ? ' · ' + o.wrongCount + ' wrong' : o.met ? ' ✓' : ''}
                  {o.shutterClosed ? ' · Closed' : ''}
                </b>
              ))}
            </div>
            {stats}
            <button aria-expanded={hint} onClick={() => setHint(!hint)}>
              Hint
            </button>
            <button onClick={() => loadLayout(true)}>Load Reference</button>
            {hint && <p>{level.hint}</p>}
            {storageFailed && <p role="alert">Storage unavailable. Changes last for this session only.</p>}
          </div>
        )}
        {status && <ScenarioHUD status={status} stock={shownStock} />}
        <div className="factory-board">
          <canvas
            ref={canvas}
            aria-label="Factory wall. Drag to pan, scroll to zoom, click a cabinet to inspect."
            data-tool={!!tool}
            onPointerDown={(e) => {
              if (!camera.current || e.button) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, start: camera.current };
              const p = position(e);
              if (!tool && level && !past) {
                const index = s.cabinets.findIndex((c) => inside(p, c, 24));
                if (index >= 0) {
                  moving.current = s.cabinets[index];
                  select(index);
                  setLibraryOpen(false);
                }
              }
              if (tool || moving.current) origin.current = pointer.current = p;
            }}
            onPointerMove={(e) => {
              if ((tool || moving.current) && camera.current) {
                pointer.current = position(e);
                return;
              }
              const d = drag.current;
              if (d)
                camera.current = {
                  ...d.start,
                  x: d.start.x + e.clientX - d.x,
                  y: d.start.y + e.clientY - d.y,
                };
            }}
            onPointerLeave={() => {
              if (!drag.current) pointer.current = undefined;
            }}
            onPointerCancel={cancelDrag}
            onPointerUp={finish}
          />
          {tool === 'ramp' && (
            <button
              className="board-undo"
              disabled={!s.ramps.length}
              onClick={() => {
                recorder.command({ cmd: 'remove_ramp', index: s.ramps.length - 1 });
                saveLayout();
              }}
            >
              Remove Last Ramp
            </button>
          )}
          {tool === 'conveyor' && (
            <button
              className="board-undo"
              disabled={!s.conveyors.length}
              onClick={() => {
                recorder.command({ cmd: 'remove_conveyor', index: s.conveyors.length - 1 });
                saveLayout();
              }}
            >
              Remove Last Conveyor
            </button>
          )}
          {(tool || past) && (
            <div className="lab-tip">
              {past
                ? 'Replay · Return to Live to edit'
                : tool === 'conveyor'
                  ? 'Drag horizontally in the direction of travel'
                  : tool === 'ramp'
                    ? 'Drag across open board · Free ramp'
                    : 'Click to stamp · Teal marks a valid position'}
            </div>
          )}
        </div>
        <aside className="frosted-pill">
          <nav className="factory-row">
            <button
              aria-pressed={!libraryOpen}
              onClick={() => {
                setLibraryOpen(false);
                setTool(undefined);
              }}
            >
              <Wrench /> Inspector
            </button>
            <button aria-pressed={libraryOpen} onClick={() => setLibraryOpen(true)}>
              {level ? 'Library' : 'Blueprints'}
            </button>
          </nav>
          {libraryOpen ? (
            <>
              {level && (
                <>
                  <h2>Workshop Library</h2>
                  <div className="factory-row new-box">
                    <select
                      aria-label="Chassis"
                      value={chassis}
                      onChange={(e) => setChassis(e.target.value as keyof typeof CHASSIS)}
                    >
                      {Object.entries(chassisNames).map(([k, name]) => (
                        <option key={k} value={k}>
                          {name}
                        </option>
                      ))}
                    </select>
                    <button className="primary" disabled={past} onClick={() => edit()}>
                      + New Cabinet
                    </button>
                  </div>
                </>
              )}
              {!level && !tracker && <p>Workshop Stock · {materials(stock)}</p>}
              {Object.values(library).map((versions) => {
                const v = versions[versions.length - 1];
                const affordable = !!level || canAfford(stock, v.stampCost);
                return (
                  <section key={v.id}>
                    <div className="factory-row">
                      <h2>
                        {v.familyId} · v{v.version}
                      </h2>
                      {(['brass', 'gold'] as const).map((m) => (
                        <small className="medal" data-earned={!!v[m]?.passed} key={m}>
                          {m}
                          {v[m]?.passed ? ' ✓' : v[m] ? ' ×' : ''}
                        </small>
                      ))}
                    </div>
                    <p>
                      <b>{v.blueprint.name}</b>
                    </p>
                    {level ? (
                      <small className="size-badge">{chassisNames[v.blueprint.chassis]}</small>
                    ) : (
                      <p>Stamp · {materials(v.stampCost)}</p>
                    )}
                    {!affordable && <small>Insufficient stock</small>}
                    <div className="factory-row">
                      <button disabled={past} onClick={() => edit(v)}>
                        Edit
                      </button>
                      <button
                        disabled={past || !affordable}
                        aria-pressed={tool === v}
                        onClick={() => setTool(tool === v ? undefined : v)}
                      >
                        {tool === v ? 'Cancel stamp' : level ? 'Stamp' : 'Stamp Copy'}
                      </button>
                    </div>
                    {previewRetrofit(s, installed, v).swaps.length > 0 && v.version > 1 && (
                      <button
                        className="wide"
                        disabled={past}
                        onClick={() => {
                          resume.current = playing;
                          play(false);
                          refresh();
                          setTarget(v);
                          setTool(undefined);
                        }}
                      >
                        Preview Retrofit
                      </button>
                    )}
                  </section>
                );
              })}
              {level && (
                <button
                  className="wide"
                  onClick={() => {
                    if (window.confirm('Reset all levels and delete custom blueprints?')) resetProgress();
                  }}
                >
                  Reset Progress
                </button>
              )}
            </>
          ) : !cabinet ? (
            <p>Choose a cabinet from the Library and stamp it onto the board.</p>
          ) : (
            <>
              <div className="factory-row">
                <h2>
                  {cabinet.id} {!past && ' · v' + installed[cabinet.id].version}
                </h2>
                <span className={'pilot ' + cabinet.pilot}>{cabinet.pilot}</span>
              </div>
              <select
                className="factory-name"
                aria-label="Inspect cabinet"
                value={selected}
                onChange={(e) => select(Number(e.target.value))}
              >
                {s.cabinets.map((c, i) => (
                  <option key={c.id} value={i}>
                    {c.blueprint.name}
                  </option>
                ))}
              </select>
              <small>
                {
                  {
                    bench_10x6: '10×6 Bench',
                    pocket_6x6: '6×6 Pocket',
                    chimney_6x12: '6×12 Chimney',
                    grand_12x10: '12×10 Grand',
                  }[cabinet.blueprint.chassis]
                }
              </small>
              <button
                className="wide primary"
                disabled={past}
                onClick={() => edit(installed[cabinet.id], cabinet.id)}
              >
                Edit on Workbench
              </button>
              {level && (
                <button
                  disabled={past}
                  className="wide"
                  onClick={() => {
                    recorder.command({ cmd: 'remove_cabinet', cabinetId: cabinet.id });
                    delete installed[cabinet.id];
                    select(0);
                    setLibraryOpen(true);
                    saveLayout();
                  }}
                >
                  Remove Cabinet
                </button>
              )}
              <section>
                <label>
                  <span className="factory-row">
                    <b>Supply torque</b>
                    {s.supplyTorque.toFixed(1)} Nm · Load {s.loadTorque} Nm
                  </span>
                  <input
                    type="range"
                    disabled={past}
                    min="0"
                    max="12"
                    step=".1"
                    value={s.supplyTorque}
                    onChange={(e) => {
                      recorder.command({ cmd: 'torque', supplyTorque: Number(e.target.value) });
                      refresh();
                    }}
                  />
                </label>
              </section>
              <section>
                <h2>Exit shutters</h2>
                {cabinet.blueprint.ports.filter(isExit).map((p) => {
                  const timed = schedule?.portId === p.id && schedule.cabinetId === cabinet.id;
                  return (
                    <div key={p.id} className="factory-row shutter">
                      <span>
                        {p.id}
                        {p.kind === 'relief_throat' ? ' · relief' : ''}
                      </span>
                      {timed && (
                        <button disabled={past} aria-pressed={auto} onClick={() => setAuto(!auto)}>
                          Auto
                        </button>
                      )}
                      <button
                        disabled={past}
                        aria-label={p.id + ' shutter'}
                        aria-pressed={cabinet.shutters[p.id]}
                        onClick={() => {
                          if (timed) setAuto(false);
                          recorder.command({
                            cmd: 'shutter',
                            cabinetId: cabinet.id,
                            portId: p.id,
                            closed: !frame.current.cabinets[selected].shutters[p.id],
                          });
                          refresh();
                        }}
                      >
                        {cabinet.shutters[p.id] ? 'Closed' : 'Open'}
                      </button>
                    </div>
                  );
                })}
              </section>
              <Tests key={cabinet.id + installed[cabinet.id]?.id} sim={sim} cabinet={cabinet} tick={s.tick} />
              <Ledger cabinet={cabinet} />
              <section>
                <div className="factory-row">
                  <h2>Recovery tray</h2>
                  <b>{s.recoveryTray.length} items</b>
                </div>
                <p>{counts(s.recoveryTray) || 'Empty'}</p>
                <button
                  disabled={past}
                  className="wide"
                  onClick={() => {
                    const start = frame.current.recoveryTray.length;
                    recorder.command({ cmd: 'drain', cabinetId: cabinet.id });
                    refresh();
                    setLastDrain(
                      cabinet.blueprint.name +
                        ' · ' +
                        (counts(frame.current.recoveryTray.slice(start)) || '0 items'),
                    );
                  }}
                >
                  Drain to Recovery Tray
                </button>
                {lastDrain && <p role="status">Last drain · {lastDrain}</p>}
              </section>
            </>
          )}
        </aside>
        <footer className="frosted-pill">
          <label>
            Rewind{' '}
            <input
              type="range"
              aria-label="Rewind"
              min={recorder.oldestTick}
              max={recorder.latestTick}
              value={s.tick}
              onPointerDown={() => {
                play(false);
                refresh();
              }}
              onChange={(e) => seek(Number(e.target.value))}
            />
          </label>
          <span>
            Tick {s.tick} · {(s.tick * FIXED_DT).toFixed(2)} s
          </span>
          <button
            className={past ? 'primary' : ''}
            onClick={() => {
              seek(recorder.latestTick);
              play(true);
            }}
          >
            Live
          </button>
        </footer>
        {level && completion === 'open' && (
          <Completion
            title={level.title}
            next={
              level.id < FACTORY_LEVELS.length
                ? () => restart(undefined, FACTORY_LEVELS[level.id])
                : undefined
            }
            replay={() => restart()}
            keep={() => {
              setCompletion('dismissed');
              play(true);
            }}
          />
        )}
        {target && (
          <Retrofit
            target={target}
            snapshot={s}
            session={session}
            recorder={recorder}
            close={close}
            onApplied={saveLayout}
          />
        )}
      </main>
      {editing && (
        <div className="lab-overlay" role="dialog" aria-label="Cabinet Workbench">
          <CabinetWorkbench
            initialBlueprint={editing.blueprint}
            versionLabel={editing.version?.id ?? 'New cabinet'}
            failureProfile={editing.profile}
            onClose={close}
            onSaveVersion={save}
          />
        </div>
      )}
    </>
  );
}

function Completion({
  title,
  next,
  replay,
  keep,
}: {
  title: string;
  next?: () => void;
  replay: () => void;
  keep: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog className="lab-retrofit frosted-pill" aria-label="Level Complete" ref={dialog} onCancel={keep}>
      <h2>✓ Level Complete</h2>
      <h3>{title}</h3>
      <p>Your cabinets stay saved in the Workshop Library for every level.</p>
      {next && (
        <button className="wide primary" onClick={next}>
          Next Level →
        </button>
      )}
      <div className="factory-row">
        <button className="wide" onClick={keep}>
          Keep Watching
        </button>
        <button className="wide" onClick={replay}>
          Replay Level
        </button>
      </div>
    </dialog>
  );
}

function counts(items: FactorySnapshot['recoveryTray']) {
  const totals: Record<string, number> = {};
  for (const { kind } of items) totals[kind] = (totals[kind] ?? 0) + 1;
  return Object.entries(totals)
    .map(([k, n]) => n + ' ' + k.replaceAll('_', ' '))
    .join(' · ');
}

function Ledger({ cabinet }: { cabinet: Cabinet }) {
  const fields = ['offered', 'accepted', 'produced', 'consumed', 'delivered', 'scrapped', 'final'] as const;
  const balanced = balances(cabinet.ledger);
  return (
    <section>
      <div className="factory-row">
        <h2>Material ledger</h2>
        <b className={balanced ? 'good' : 'bad'}>{balanced ? '✓ BALANCED' : 'IMBALANCE'}</b>
      </div>
      <table>
        <thead>
          <tr>
            <th>Material</th>
            {fields.map((f) => (
              <th key={f}>
                <abbr title={f}>{f.slice(0, 3)}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(cabinet.ledger)
            .filter(([, row]) => Object.values(row).some(Boolean))
            .map(([k, row]) => (
              <tr key={k}>
                <th>{k.replaceAll('_', ' ')}</th>
                {fields.map((f) => (
                  <td key={f}>{row[f]}</td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </section>
  );
}

type TestName = 'Brass' | 'Gold' | 'Replay';
function Tests({ cabinet, sim, tick }: { cabinet: Cabinet; sim: FactorySimulation; tick: number }) {
  const [result, setResult] = useState<{
    name: TestName;
    passed: boolean;
    pilot: string;
    rate: number;
    yieldPct: number;
    recovery: string;
    balanced: boolean;
    summary: string;
  }>();
  function run(name: TestName) {
    const bp = cabinet.blueprint;
    const gold = name === 'Gold' ? runGoldCertification(bp) : undefined;
    const r =
      gold ??
      (name === 'Brass'
        ? runBrassCertification(bp)
        : runBenchFailureProfile(bp, sim.captureFailureProfile(cabinet.id)));
    const recoveries = [...r.recoveries, ...(gold?.individual.flatMap((a) => a.recoveries) ?? [])];
    const recovery = !recoveries.length
      ? '—'
      : recoveries.some((a) => a.elapsed === undefined)
        ? 'Incomplete'
        : (Math.max(...recoveries.map((a) => a.elapsed ?? 0)) * FIXED_DT).toFixed(2) + ' s';
    setResult({
      name,
      passed: r.passed,
      pilot: r.snapshot.cabinets[0].pilot,
      rate: r.testedPerMinute,
      yieldPct: r.productiveYield * 100,
      recovery,
      balanced: r.conserved,
      summary:
        r.profile.length +
        ' ticks · ' +
        r.deliveries.length +
        ' delivered · ' +
        r.wrong +
        ' misrouted · ' +
        r.snapshot.activeItemCount +
        ' remaining',
    });
  }
  return (
    <section>
      <h2>Bench tests</h2>
      <div className="factory-row">
        {(['Brass', 'Gold'] as const).map((name) => (
          <button key={name} onClick={() => run(name)}>
            Run {name} Cert (8×)
          </button>
        ))}
      </div>
      <button className="wide" disabled={!tick} onClick={() => run('Replay')}>
        Reproduce on Bench
      </button>
      {result && (
        <div className="spec" role="status">
          <div className="factory-row">
            <strong>{result.name === 'Replay' ? 'Bench replay' : result.name + ' spec plate'}</strong>
            {result.name === 'Replay' ? (
              <span className={'pilot ' + result.pilot}>{result.pilot}</span>
            ) : (
              <b className={result.passed ? 'good' : 'bad'}>{result.passed ? 'PASS' : 'FAIL'}</b>
            )}
          </div>
          <p>
            Tested rate {result.rate.toFixed(1)}/min · Yield {result.yieldPct.toFixed(1)}%
          </p>
          <p>
            Max recovery {result.recovery} · Ledger {result.balanced ? 'balanced ✓' : 'unbalanced'}
          </p>
          <small>{result.summary}</small>
        </div>
      )}
    </section>
  );
}

type Status = ReturnType<ScenarioTracker['status']>;
class LabSession {
  library = createInitialLibrary();
  installed: InstalledVersions = {};
  stock: WorkshopStock = { ...STARTING_STOCK };
  tracker?: ScenarioTracker;
  history = new Map<number, { status: Status; stock: WorkshopStock }>();
  fast: boolean;
  constructor(
    preset: number | undefined,
    fast: boolean,
    campaign: FactoryCampaignSave,
    readonly levelId?: number,
  ) {
    this.fast = fast;
    if (preset === undefined && levelId) {
      this.library = campaign.library;
      for (const c of campaign.levelLayouts[levelId]?.cabinets ?? [])
        this.installed[c.id] = this.library[c.familyId][c.version - 1];
      return;
    }
    if (preset === undefined) return;
    if (!preset) {
      this.tracker = new ScenarioTracker({ fastMode: fast });
      this.history.set(0, { status: this.tracker.status(), stock: { ...this.stock } });
    }
    for (const c of presets[preset].wall.cabinets) {
      const family =
        c.blueprint === GEODE_CRUSHER_CHIMNEY
          ? 'crusher'
          : c.id === 'kiln' || c.blueprint === RUBBER_KILN_BENCH
            ? 'kiln'
            : 'sorter';
      const base = this.library[family][0];
      this.installed[c.id] =
        !preset || c.blueprint === MAG_SORTER_BENCH || c.blueprint === GEODE_CRUSHER_CHIMNEY
          ? base
          : publishVersion(this.library, family, c.blueprint);
    }
  }
}

const products = { iron_nugget: 'Iron', raw_crystal: 'Crystal', cured_rubber: 'Cured Rubber' };
const keys = Object.keys(products) as (keyof typeof products)[];
function materials(cost: WorkshopStock, delta = false) {
  return (
    keys
      .filter((k) => cost[k])
      .map((k) => {
        const n = cost[k]!;
        return (delta ? (n > 0 ? 'Spend ' : 'Refund ') : '') + Math.abs(n) + ' ' + products[k];
      })
      .join(' · ') || 'No change'
  );
}
function ScenarioHUD({ status: s, stock }: { status: Status; stock: WorkshopStock }) {
  return (
    <div className="lab-hud frosted-pill">
      <div className="lab-goal">
        <b>{s.phase === 'complete' ? 'Complete' : 'Phase ' + s.phase}</b> {s.prompt}
        <progress aria-label="Phase progress" value={s.progress} max={1} />
      </div>
      <div className="lab-rates">
        {keys.map((k) => (
          <span key={k}>
            {products[k]}
            <strong>
              {s.rates[k]} / {s.targets[k]} <small>per min</small>
            </strong>
          </span>
        ))}
        <span>
          Gutter Recirculation
          <strong>
            {s.recirculationRatePerMin} <small>items/min</small>
          </strong>
        </span>
        {s.secondsUntilToggle !== null && (
          <span>
            Shutters
            <strong>
              {s.shutterClosed ? 'CLOSED' : 'OPEN'} · {Math.ceil(s.secondsUntilToggle)}s
            </strong>
          </span>
        )}
      </div>
      <div>
        <h2>Workshop Stock</h2>
        <div className="lab-stock">
          {keys.map((k) => (
            <span key={k}>
              {products[k]} <b>{stock[k] ?? 0}</b>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
function summary(
  r: WorkbenchCertResult['brass'] | WorkbenchCertResult['gold'],
): BlueprintCertSummary | undefined {
  if (!r) return;
  const times = [
    ...r.recoveries,
    ...('individual' in r ? r.individual.flatMap((a) => a.recoveries) : []),
  ].map((a) => a.elapsed);
  return {
    passed: r.passed,
    testedRatePerMin: r.testedPerMinute,
    yieldPct: r.productiveYield * 100,
    balanced: r.conserved,
    maxRecoverySec:
      times.length && times.every((t) => t !== undefined) ? Math.max(...times) * FIXED_DT : undefined,
  };
}
function Retrofit({
  target,
  snapshot,
  session,
  recorder,
  close,
  onApplied,
}: {
  onApplied: () => void;
  target: BlueprintVersion;
  snapshot: FactorySnapshot;
  session: LabSession;
  recorder: ExactReplayRecorder;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const { installed, stock } = session;
  const batch = previewRetrofit(snapshot, installed, target);
  const { compatible, awaitingDrain, requiresReroute } = batch.counts;
  return (
    <dialog ref={dialog} className="lab-retrofit frosted-pill" onCancel={close} aria-label="Retrofit Preview">
      <h2>Retrofit Preview · {target.id}</h2>
      <h3>{target.blueprint.name}</h3>
      <p>
        {compatible} compatible · {awaitingDrain} awaiting drain · {requiresReroute} require reroute
      </p>
      {!!awaitingDrain && <p>Occupied copies drain to the recovery tray before deployment.</p>}
      {(['canary', 'batch'] as const).map((mode) => {
        const plan = mode === 'batch' ? batch : previewRetrofit(snapshot, installed, target, mode);
        // Supply the exact positive costs for a free campaign retrofit.
        const budget = session.levelId
          ? Object.fromEntries(Object.entries(plan.costDelta).map(([k, n]) => [k, Math.max(0, n)]))
          : stock;
        const affordable = canAfford(budget, plan.costDelta);
        return (
          <section key={mode}>
            <b>{plan.swaps.map((c) => c.id).join(', ') || 'No eligible copies'}</b>
            <p>
              {session.levelId ? 'Free retrofit' : 'Stock · ' + materials(plan.costDelta, true)}
              <br />
              Torque · {plan.torqueDelta > 0 ? '+' : ''}
              {plan.torqueDelta} Nm
            </p>
            {!affordable && <small>Insufficient stock</small>}
            <button
              className="wide primary"
              disabled={!affordable || !plan.swaps.length}
              onClick={() => {
                if (executeRetrofit(recorder, installed, target, budget, mode).applied) {
                  onApplied();
                  close();
                }
              }}
            >
              {mode === 'batch' ? 'Retrofit All Compatible' : 'Canary Deploy (1 Copy)'}
            </button>
          </section>
        );
      })}
      <button className="wide" onClick={close}>
        Library Only
      </button>
    </dialog>
  );
}

function inside(p: Point, c: Cabinet, pad: number) {
  const { width, height } = CHASSIS[c.blueprint.chassis];
  return p.x >= c.x - pad && p.y >= c.y - pad && p.x <= c.x + width + pad && p.y <= c.y + height + pad;
}
// Project the cabinet and rotated ramp onto both pairs of edge normals.
function intersects(c: Point, size: Pick<Box, 'width' | 'height'>, r: Box) {
  const w = size.width / 2,
    h = size.height / 2;
  const dx = r.x - c.x - w,
    dy = r.y - c.y - h;
  const a = Math.cos(r.angle ?? 0),
    b = Math.sin(r.angle ?? 0);
  const A = Math.abs(a),
    B = Math.abs(b),
    u = r.width / 2,
    v = r.height / 2;
  return (
    Math.abs(dx) < w + A * u + B * v &&
    Math.abs(dy) < h + B * u + A * v &&
    Math.abs(dx * a + dy * b) < u + w * A + h * B &&
    Math.abs(dy * a - dx * b) < v + w * B + h * A
  );
}
function onBoard(wall: FactorySnapshot, p: Point) {
  return !wall.bounds || (p.x >= 0 && p.y >= 0 && p.x <= wall.bounds.width && p.y <= wall.bounds.height);
}
function makeRamp(wall: FactorySnapshot, a?: Point, b?: Point): Box | undefined {
  if (!a || !b || !onBoard(wall, a) || !onBoard(wall, b)) return;
  const ramp = {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    width: Math.hypot(b.x - a.x, b.y - a.y),
    height: 12,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  };
  if (ramp.width >= 20 && !wall.cabinets.some((c) => intersects(c, CHASSIS[c.blueprint.chassis], ramp)))
    return ramp;
}
function makeConveyor(wall: FactorySnapshot, a?: Point, b?: Point): WallConveyor | undefined {
  if (!a || !b || !onBoard(wall, a) || !onBoard(wall, { x: b.x, y: a.y })) return;
  const belt = {
    x: (a.x + b.x) / 2,
    y: a.y,
    width: Math.abs(b.x - a.x),
    height: 14,
    strength: b.x > a.x ? 180 : -180,
  };
  if (belt.width >= 20 && !wall.cabinets.some((c) => intersects(c, CHASSIS[c.blueprint.chassis], belt)))
    return belt;
}
function movePreview(wall: FactorySnapshot, c: Cabinet, start: Point, p: Point) {
  const { width, height } = CHASSIS[c.blueprint.chassis];
  return placement(
    wall,
    { familyId: c.id, blueprint: c.blueprint },
    false,
    { x: c.x + width / 2 + p.x - start.x, y: c.y + height / 2 + p.y - start.y },
    c.id,
  );
}
function placement(
  wall: FactorySnapshot,
  v: Pick<BlueprintVersion, 'familyId' | 'blueprint'>,
  scenario: boolean,
  p?: Point,
  movingId?: string,
) {
  const { width, height } = CHASSIS[v.blueprint.chassis];
  const slots = scenario
    ? Object.entries(SLOT_ANCHORS)
        .filter(([id]) => !wall.cabinets.some((c) => c.id === id))
        .map(([id, pos]) => ({ id, ...pos, width: 800, height: 480 }))
    : [];
  if (!p) return { slots };
  const slot = slots.find((s) => p.x >= s.x && p.x <= s.x + s.width && p.y >= s.y && p.y <= s.y + s.height);
  const snap = (n: number) => Math.round(n / SUB_STEP) * SUB_STEP;
  const x = slot?.x ?? snap(p.x - width / 2),
    y = slot?.y ?? snap(p.y - height / 2);
  let n = wall.cabinets.length;
  while (wall.cabinets.some((c) => c.id === v.familyId + '-' + n)) n++;
  const id = movingId ?? slot?.id ?? v.familyId + '-' + n;
  const box = { x: x + width / 2, y: y + height / 2, width, height };
  const valid =
    (!slot ||
      (v.familyId === 'sorter' &&
        v.blueprint.chassis === 'bench_10x6' &&
        v.blueprint.ports.some(isIntake))) &&
    (!wall.bounds ||
      (x >= 0 && y >= 0 && x + width <= wall.bounds.width && y + height <= wall.bounds.height)) &&
    (!wall.gutterY || y + height < wall.gutterY) &&
    !wall.cabinets.some((c) => c.id !== movingId && intersects(c, CHASSIS[c.blueprint.chassis], box)) &&
    !slots.some((s) => s !== slot && intersects(s, s, box)) &&
    ![...wall.ramps, ...wall.catchers, ...(wall.conveyors ?? [])].some((r) => intersects({ x, y }, box, r));
  return { slots, ghost: { id, x, y, width, height, valid, blueprint: v.blueprint } };
}

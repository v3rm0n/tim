import { useEffect, useRef, useState, type JSX, type PointerEvent } from 'react';
import {
  ArrowLeft,
  Award,
  Fan,
  Hammer,
  Lamp,
  Magnet,
  PanelTop,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Scale,
  Settings2,
  Trash2,
  Undo2,
  Wrench,
  Anvil,
  RollerCoaster,
  ToggleLeft,
  Triangle,
} from 'lucide-react';
import { initRapier } from '../../engine/simulation';
import { runBenchFailureProfile, runBrassCertification, runGoldCertification } from '../certification';
import { fixtureFits, isExit, isIntake, portBox, wallSegments } from '../chassisGeometry';
import { FactorySimulation, type FactorySnapshot } from '../factorySimulation';
import {
  CHASSIS,
  CHASSIS_CELL as CELL,
  FIXED_DT,
  MATERIALS,
  SUB_STEP,
  emptyLedger,
  type CabinetBlueprint,
  type CabinetFixture,
  type CabinetPort,
  type FactoryItemKind,
  type FailureProfile,
  type Point,
} from '../types';
import { fitView, paintFactory } from './factoryRenderer';
import './CabinetWorkbench.css';

export interface WorkbenchCertResult {
  brass?: ReturnType<typeof runBrassCertification>;
  gold?: ReturnType<typeof runGoldCertification>;
}

export interface CabinetWorkbenchProps {
  initialBlueprint: CabinetBlueprint;
  versionLabel?: string;
  failureProfile?: FailureProfile;
  onSaveVersion: (blueprint: CabinetBlueprint, certs: WorkbenchCertResult) => void;
  onClose: () => void;
}

type Part = CabinetFixture | CabinetPort;
type Selection = { type: 'fixtures' | 'ports'; id: string };
type Trails = Map<FactoryItemKind, Point[]>;
const colors = {
  iron_nugget: '#35495f',
  rubber_husk: '#bf4729',
  raw_geode: '#795032',
  raw_crystal: '#008982',
  slag_gravel: '#595350',
  cured_rubber: '#fa6715',
  carbon_charge: '#292320',
};
const parts = [
  ['plank', PanelTop, 160, 12],
  ['magnet', Magnet, 240, 180],
  ['fan', Fan, 160, 100],
  ['conveyor', RollerCoaster, 240, 16],
  ['anvil', Anvil, 140, 24],
  ['cam_hammer', Hammer, 80, 32],
  ['focal_lamp', Lamp, 200, 100],
  ['pressure_switch', ToggleLeft, 160, 100],
  ['input_gate', Settings2, 80, 12],
  ['overflow_weir', Triangle, 120, 14],
  ['seesaw', Scale, 160, 16],
] as const;
const sides = ['top', 'bottom', 'left', 'right'] as const;
const portKinds = [
  'standard_throat',
  'metered_throat',
  'exit_throat',
  'relief_throat',
  'through_axle',
  'optical_lens',
] as const;
const feeds = ['iron_nugget', 'rubber_husk', 'raw_geode'] as const;
const title = (s: string) => s.replaceAll('_', ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());
const turn = Math.PI / 12;
const horizontal = (side: CabinetPort['side']) => side === 'top' || side === 'bottom';
function slots(bp: CabinetBlueprint) {
  const size = CHASSIS[bp.chassis];
  return sides.flatMap((side) =>
    Array.from({ length: horizontal(side) ? size.cols : size.rows }, (_, slotCell) => ({ side, slotCell })),
  );
}
function portError(bp: CabinetBlueprint) {
  try {
    wallSegments(bp);
    return '';
  } catch (error) {
    return String(error).replace('RangeError: ', '') + ' · Move overlapping or off-edge ports.';
  }
}
function select(part: Part): Selection {
  return { type: 'side' in part ? 'ports' : 'fixtures', id: part.id };
}
function replace(bp: CabinetBlueprint, part: Part) {
  return 'side' in part
    ? { ...bp, ports: bp.ports.map((p) => (p.id === part.id ? part : p)) }
    : { ...bp, fixtures: bp.fixtures.map((f) => (f.id === part.id ? part : f)) };
}
function nextId(bp: CabinetBlueprint, kind: string) {
  let n = 1;
  while ([...bp.ports, ...bp.fixtures].some((p) => p.id === kind + '-' + n)) n++;
  return kind + '-' + n;
}

// Build poses use the authored position, including the closed position of a gate.
function buildScene(bp: CabinetBlueprint): FactorySnapshot {
  const blueprint = portError(bp)
    ? {
        ...bp,
        ports: bp.ports.reduce<CabinetPort[]>((valid, p) => {
          const ports = [...valid, p];
          return portError({ ...bp, ports }) ? valid : ports;
        }, []),
      }
    : bp;
  return {
    ramps: [],
    catchers: [],
    gutterY: undefined,
    gutterCount: 0,
    tick: 0,
    reservedSlots: 0,
    maxActiveItems: 256,
    activeItemCount: 0,
    actualRPM: 0,
    supplyTorque: 0,
    loadTorque: 0,
    phase: 0.8,
    deliveries: [],
    recoveryTray: [],
    caught: {},
    items: [],
    cabinets: [
      {
        id: 'bench',
        x: 0,
        y: 0,
        blueprint,
        ledger: emptyLedger(),
        pilot: 'starved',
        shutters: {},
        fixtures: bp.fixtures.map((f) => ({ ...f, active: false, offset: 0 })),
      },
    ],
  };
}

// Keep the upper rim accessible beneath the floating playback controls.
function workCamera(canvas: HTMLCanvasElement, scene: FactorySnapshot) {
  const view = fitView(canvas, scene);
  const size = CHASSIS[scene.cabinets[0].blueprint.chassis];
  const scale = Math.min(view.scale, Math.max(0, canvas.clientHeight - 58) / (size.height + 96));
  return {
    scale,
    x: (canvas.clientWidth - size.width * scale) / 2,
    y: (canvas.clientHeight + 58 - size.height * scale) / 2,
  };
}

function draw(
  canvas: HTMLCanvasElement,
  bp: CabinetBlueprint,
  selection: Selection | undefined,
  trails: Trails,
  live?: FactorySnapshot,
) {
  const scene = live ?? buildScene(bp);
  const camera = workCamera(canvas, scene);
  if (!camera.scale) return;
  paintFactory(canvas, scene, camera, '');
  const g = canvas.getContext('2d')!;
  g.save();
  g.translate(camera.x, camera.y);
  g.scale(camera.scale, camera.scale);
  const { width, height } = CHASSIS[bp.chassis];
  const unit = 1 / camera.scale;
  function dot(x: number, y: number, radius: number, color: string) {
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }
  for (const [kind, samples] of trails) {
    samples.forEach(({ x, y }, i) => {
      g.globalAlpha = 0.16 + (0.46 * i) / samples.length;
      dot(x, y, 2.6 * unit, colors[kind]);
    });
  }
  g.globalAlpha = 1;
  if (!live) {
    for (let x = 0; x <= width; x += SUB_STEP)
      for (let y = 0; y <= height; y += SUB_STEP)
        dot(x, y, (x % CELL || y % CELL ? 0.9 : 1.8) * unit, '#54391856');
    g.fillStyle = '#704523aa';
    for (let x = 0; x <= width; x += CELL) {
      g.fillRect(x - 1, -24, 2, 10);
      g.fillRect(x - 1, height + 14, 2, 10);
    }
    for (let y = 0; y <= height; y += CELL) {
      g.fillRect(-24, y - 1, 10, 2);
      g.fillRect(width + 14, y - 1, 10, 2);
    }
    for (const slot of slots(bp)) {
      const p = bp.ports.find((p) => p.side === slot.side && p.slotCell === slot.slotCell);
      const b = portBox(bp, { ...slot, width: 72, kind: 'exit_throat', id: '' });
      dot(b.x, b.y, 6 * unit, '#fff8dd');
      dot(b.x, b.y, 4 * unit, p ? '#126c67' : '#96673988');
    }
    const drawnPorts = scene.cabinets[0].blueprint.ports;
    for (const part of [...bp.fixtures, ...bp.ports]) {
      const selected = selection?.id === part.id && selection.type === select(part).type;
      const bad = 'side' in part ? !drawnPorts.includes(part) : !fixtureFits(bp, part);
      if (!selected && !bad) continue;
      const b = 'side' in part ? portBox(bp, part) : part;
      g.save();
      g.translate(b.x, b.y);
      g.rotate(b.angle ?? 0);
      g.strokeStyle = bad ? '#b12818' : '#006b67';
      g.lineWidth = 2 * unit;
      const w = b.width / 2 + 4,
        h = b.height / 2 + 4;
      g.fillStyle = bad ? '#ee34242b' : '#00c6ba12';
      g.fillRect(-w, -h, w * 2, h * 2);
      g.strokeRect(-w, -h, w * 2, h * 2);
      if (selected)
        for (const x of [-w, w])
          for (const y of [-h, h]) {
            dot(x, y, 4 * unit, '#fffae9');
            g.stroke();
          }
      g.restore();
    }
  }
  g.restore();
}

function SpecPlate({ result, gold }: { result: NonNullable<WorkbenchCertResult['brass']>; gold: boolean }) {
  const cycles = result.recoveries;
  const max = Math.max(...cycles.map((r) => r.elapsed ?? Infinity));
  return (
    <div className={'cw-plate' + (gold ? ' cw-gold' : '')}>
      <strong>
        <Award /> {gold ? 'Gold Seal' : 'Brass'} · {result.passed ? 'PASS' : 'FAIL'}
      </strong>
      <div>
        Tested rate <b>{result.testedPerMinute.toFixed(1)} / min</b>
      </div>
      <div>
        Yield <b>{(result.productiveYield * 100).toFixed(1)}%</b>
      </div>
      <div>
        Ledger balanced <b>{result.conserved ? '✓' : '✗'}</b>
      </div>
      {gold && (
        <>
          <div>
            Max recovery <b>{Number.isFinite(max) ? (max * FIXED_DT).toFixed(2) + ' s' : 'Incomplete'}</b>
          </div>
          <div>
            Stall cycles <b>{cycles.length}×</b>
          </div>
        </>
      )}
    </div>
  );
}

export function CabinetWorkbench({
  initialBlueprint,
  versionLabel,
  failureProfile,
  onSaveVersion,
  onClose,
}: CabinetWorkbenchProps): JSX.Element {
  const [bp, setBlueprint] = useState(initialBlueprint);
  const [past, setPast] = useState<CabinetBlueprint[]>([]);
  const [future, setFuture] = useState<CabinetBlueprint[]>([]);
  const [selection, setSelection] = useState<Selection>();
  const [ports, setPorts] = useState(false);
  const [hint, setHint] = useState('');
  const [certs, setCerts] = useState<WorkbenchCertResult>({});
  const [report, setReport] = useState('');
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [playback, setPlayback] = useState<{ label: string; profile: FailureProfile }>();
  const [speed, setSpeed] = useState(1);
  const [generation, reset] = useState(0);
  const [status, setStatus] = useState('');
  const [closed, setClosed] = useState<string[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const trails = useRef<Trails>(new Map());
  const simulation = useRef<FactorySimulation | null>(null);
  const drag = useRef<{ part: Part; start: Point; original: CabinetBlueprint; pointer: number } | null>(null);
  const size = CHASSIS[bp.chassis];
  const fixture =
    !ports && selection?.type === 'fixtures' ? bp.fixtures.find((f) => f.id === selection.id) : undefined;
  const port = ports && selection?.type === 'ports' ? bp.ports.find((p) => p.id === selection.id) : undefined;
  const outside = bp.fixtures.filter((f) => !fixtureFits(bp, f));
  const invalid =
    portError(bp) || (outside.length ? 'Outside chassis · ' + outside.map((f) => f.id).join(', ') : '');
  const missing = !bp.feed.length
    ? 'Choose a test feed.'
    : !bp.ports.some(isIntake)
      ? 'Add an intake throat.'
      : '';

  useEffect(() => {
    void initRapier()
      .then(() => setReady(true))
      .catch(() => setHint('Physics could not start.'));
  }, []);

  useEffect(() => {
    if (!live) return;
    const sim = new FactorySimulation(bp);
    simulation.current = sim;
    trails.current.clear();
    return () => {
      simulation.current = null;
      sim.destroy();
    };
  }, [live, bp, generation, playback]);

  useEffect(() => {
    const board = canvas.current!;
    const sim = simulation.current;
    const paint = () => {
      const snapshot = sim?.getSnapshot();
      draw(board, bp, selection, trails.current, snapshot);
      if (snapshot)
        setStatus(
          playback && snapshot.tick >= playback.profile.length
            ? 'Playback complete'
            : snapshot.cabinets[0].pilot + ' · ' + snapshot.activeItemCount + ' in cabinet',
        );
    };
    const observer = new ResizeObserver(paint);
    observer.observe(board);
    paint();
    let frame = 0;
    if (sim && !paused) {
      let last = performance.now(),
        pending = 0,
        tick = sim.getSnapshot().tick;
      const interval = bp.feed.includes('raw_geode') ? 120 : 60;
      const loop = (now: number) => {
        pending += Math.min(0.1, (now - last) / 1000) * speed;
        last = now;
        while (pending >= FIXED_DT) {
          if (playback) {
            const sample = playback.profile[tick];
            if (!sample) {
              paint();
              setPaused(true);
              return;
            }
            sim.supplyTorque = Math.max(sim.supplyTorque, sim.loadTorque);
            sim.baseRPM = sample.rpm;
            for (const [id, shut] of Object.entries(sample.shutters)) sim.setShutter('bench', id, shut);
            for (const item of sample.arrivals) {
              if (typeof item === 'string') sim.offer('bench', item);
              else sim.offerArrival('bench', item);
            }
          } else if (tick % interval === 0) sim.offer('bench', bp.feed[(tick / interval) % bp.feed.length]);
          sim.step();
          if (++tick % 2 === 0)
            for (const { kind, x, y } of sim.getSnapshot().items) {
              const samples = trails.current.get(kind) ?? [];
              samples.push({ x, y });
              if (samples.length > 150) samples.shift();
              trails.current.set(kind, samples);
            }
          pending -= FIXED_DT;
        }
        paint();
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [bp, live, selection, generation, paused, speed, closed, playback]);

  function apply(next: CabinetBlueprint) {
    setBlueprint(next);
    setCerts({});
    setReport('');
    setHint('');
  }
  function edit(next: CabinetBlueprint, original = bp) {
    setPast([...past.slice(-99), original]);
    setFuture([]);
    apply(next);
  }
  function history(redo: boolean) {
    const next = (redo ? future : past).at(-1);
    if (!next || drag.current) return;
    setPast(redo ? [...past, bp] : past.slice(0, -1));
    setFuture(redo ? future.slice(0, -1) : [...future, bp]);
    apply(next);
  }
  function focusPart(part?: Part) {
    setSelection(part && select(part));
    if (part) setPorts('side' in part);
    setHint('');
  }
  function remove() {
    if (port) edit({ ...bp, ports: bp.ports.filter((p) => p !== port) });
    if (fixture)
      edit({
        ...bp,
        fixtures: bp.fixtures
          .filter((f) => f !== fixture)
          .map((f) => (f.signal === fixture.id ? { ...f, signal: undefined } : f)),
      });
    focusPart();
  }
  function rotate(direction: number) {
    if (fixture) edit(replace(bp, { ...fixture, angle: (fixture.angle ?? 0) + direction * turn }));
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (live || drag.current || (e.target instanceof HTMLInputElement && e.target.type === 'text')) return;
      const key = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        if (key !== 'z' && key !== 'y') return;
        history(e.shiftKey || key === 'y');
      } else if (fixture && (key === 'q' || key === 'e')) rotate(key === 'q' ? -1 : 1);
      else if ((fixture || port) && (key === 'delete' || key === 'backspace')) remove();
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  });

  function addFixture([kind, , width, height]: (typeof parts)[number]) {
    const f: CabinetFixture = {
      kind,
      id: nextId(bp, kind),
      x: size.width / 2,
      y: size.height / 2,
      width,
      height,
    };
    if (kind === 'input_gate') f.signal = bp.fixtures.find((p) => p.kind === 'pressure_switch')?.id;
    const centers: Point[] = [];
    for (let x = SUB_STEP; x < size.width; x += SUB_STEP)
      for (let y = SUB_STEP; y < size.height; y += SUB_STEP)
        if (fixtureFits(bp, { ...f, x, y })) centers.push({ x, y });
    const distance = (p: Point) => Math.hypot(p.x - f.x, p.y - f.y);
    const free = centers
      .sort((a, b) => distance(a) - distance(b))
      .find((p) => bp.fixtures.every((other) => Math.hypot(other.x - p.x, other.y - p.y) >= 60));
    const part = { ...f, ...free };
    edit({ ...bp, fixtures: [...bp.fixtures, part] });
    focusPart(part);
  }
  function addPort() {
    const intake = !bp.ports.some(isIntake);
    const candidate: CabinetPort = {
      id: nextId(bp, 'port'),
      kind: intake ? 'standard_throat' : 'exit_throat',
      product: intake ? undefined : bp.feed[0],
      side: intake ? 'top' : 'bottom',
      slotCell: 0,
      width: 72,
    };
    const slot = slots(bp)
      .sort((a, b) => Number(b.side === candidate.side) - Number(a.side === candidate.side))
      .find((s) => !portError({ ...bp, ports: [...bp.ports, { ...candidate, ...s }] }));
    if (!slot) return setHint('Free a perimeter slot or repair invalid ports first.');
    const part = { ...candidate, ...slot };
    edit({ ...bp, ports: [...bp.ports, part] });
    focusPart(part);
  }
  function changePort(p: CabinetPort, original = bp, preview = false) {
    const next = replace(bp, p);
    // During a shrink several ports may need repair. Check the edited throat independently.
    const error = portError(next);
    if (
      error &&
      (!portError(original) ||
        original.ports.some(
          (other) =>
            other.id !== p.id &&
            !portError({ ...bp, ports: [other] }) &&
            portError({ ...bp, ports: [other, p] }),
        ) ||
        portError({ ...bp, ports: [p] }))
    )
      return setHint(error);
    if (preview) {
      setHint('');
      setBlueprint(next);
    } else edit(next);
  }
  function position(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const camera = workCamera(e.currentTarget, buildScene(bp));
    return {
      x: (e.clientX - rect.left - camera.x) / camera.scale,
      y: (e.clientY - rect.top - camera.y) / camera.scale,
    };
  }
  function startDrag(e: PointerEvent<HTMLCanvasElement>) {
    if (live || e.button || drag.current) return;
    e.currentTarget.focus();
    const start = position(e);
    const hit =
      bp.ports.find((p) => {
        const b = portBox(bp, p);
        return Math.abs(start.x - b.x) <= b.width / 2 + 5 && Math.abs(start.y - b.y) <= b.height / 2 + 5;
      }) ??
      [...bp.fixtures]
        .reverse()
        .sort((a, b) => a.width * a.height - b.width * b.height)
        .find((f) => {
          const c = Math.cos(f.angle ?? 0),
            s = Math.sin(f.angle ?? 0);
          const dx = start.x - f.x,
            dy = start.y - f.y;
          return (
            Math.abs(dx * c + dy * s) <= f.width / 2 + 8 && Math.abs(dy * c - dx * s) <= f.height / 2 + 8
          );
        });
    focusPart(hit);
    if (!hit) return;
    drag.current = { part: hit, start, original: bp, pointer: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLCanvasElement>) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const { part, start, original } = d;
    const point = position(e);
    const dx = point.x - start.x,
      dy = point.y - start.y;
    if (Math.hypot(dx, dy) < 3) return;
    if ('side' in part) {
      const distance = (slot: Pick<CabinetPort, 'side' | 'slotCell'>) => {
        const b = portBox(bp, { ...part, ...slot });
        return Math.hypot(b.x - point.x, b.y - point.y);
      };
      const slot = slots(bp).sort((a, b) => distance(a) - distance(b))[0];
      changePort({ ...part, ...slot }, original, true);
    } else {
      const step = e.shiftKey ? 5 : SUB_STEP;
      const snap = (n: number, max: number) => Math.round(Math.max(0, Math.min(n, max)) / step) * step;
      setBlueprint(
        replace(original, { ...part, x: snap(part.x + dx, size.width), y: snap(part.y + dy, size.height) }),
      );
    }
  }
  function finish(e: PointerEvent<HTMLCanvasElement>) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    if (e.type === 'pointercancel') setBlueprint(d.original);
    else if (bp !== d.original) edit(bp, d.original);
  }
  function test(which: 'brass' | 'gold' | 'replay') {
    setHint('');
    try {
      if (which === 'replay' && !failureProfile?.length) return;
      const result =
        which === 'gold'
          ? runGoldCertification(bp)
          : which === 'brass'
            ? runBrassCertification(bp)
            : runBenchFailureProfile(bp, failureProfile!);
      setPlayback({
        label: which === 'replay' ? 'Wall replay' : title(which) + ' test',
        profile: result.profile,
      });
      setSpeed(8);
      setPaused(false);
      setLive(true);
      if (which !== 'replay') setCerts({ ...certs, [which]: result });
      else {
        setReport(
          result.passed
            ? 'Wall jam resolved ✓'
            : result.pilots.includes('jammed')
              ? 'Jam reproduced'
              : 'Replay failed · ' +
                result.snapshot.activeItemCount +
                ' remaining, ' +
                result.wrong +
                ' misrouted.',
        );
      }
    } catch (error) {
      setHint(error instanceof Error ? error.message : 'Test failed. Check the ports.');
    }
  }
  function slider(
    key: 'width' | 'strength' | 'press' | 'release' | 'stroke',
    value: number,
    min: number,
    max: number,
  ) {
    return (
      <label className="cw-field">
        {title(key)}
        <input
          type="range"
          min={min}
          max={Math.max(value, max)}
          value={value}
          onChange={(e) => fixture && edit(replace(bp, { ...fixture, [key]: Number(e.target.value) }))}
        />
        <b>{Math.round(value)}</b>
      </label>
    );
  }
  const canTest = ready && !invalid && !missing;
  return (
    <main className="cw">
      <header className="cw-bar">
        <button onClick={onClose}>
          <ArrowLeft /> Back to Wall
        </button>
        <div className="cw-title">
          <small>Cabinet Workbench {versionLabel && ' · ' + versionLabel}</small>
          <input
            aria-label="Blueprint name"
            disabled={live}
            value={bp.name}
            onChange={(e) => edit({ ...bp, name: e.target.value })}
          />
        </div>
        <div className="cw-row">
          <button aria-pressed={!live} onClick={() => setLive(false)}>
            <Wrench /> Build
          </button>
          <button
            disabled={!canTest}
            aria-pressed={live && !playback}
            onClick={() => {
              if (!live || playback) {
                setPlayback(undefined);
                setSpeed(1);
                setClosed([]);
                setPaused(false);
                setLive(true);
              }
            }}
          >
            <Play /> Live Test
          </button>
        </div>
        <button className="cw-save" disabled={!!invalid} onClick={() => onSaveVersion(bp, certs)}>
          Save New Version
        </button>
      </header>
      <div className="cw-stage">
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label="Cabinet work surface"
          data-live={live}
          onPointerDown={startDrag}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
        />
        <div className="cw-row cw-tools">
          {live ? (
            <>
              <button
                onClick={() => {
                  if (
                    paused &&
                    playback &&
                    simulation.current?.getSnapshot().tick === playback.profile.length
                  )
                    reset(generation + 1);
                  setPaused(!paused);
                }}
              >
                {paused ? (
                  <>
                    <Play /> Play
                  </>
                ) : (
                  <>
                    <Pause /> Pause
                  </>
                )}
              </button>
              {(playback ? [1, 4, 8] : [1, 2, 4]).map((n) => (
                <button key={n} aria-pressed={n === speed} onClick={() => setSpeed(n)}>
                  {n}×
                </button>
              ))}
              <button
                onClick={() => {
                  setClosed([]);
                  setPaused(false);
                  reset(generation + 1);
                }}
              >
                <RotateCcw /> Reset
              </button>
            </>
          ) : (
            <>
              <button aria-label="Undo" title="Undo" disabled={!past.length} onClick={() => history(false)}>
                <Undo2 />
              </button>
              <button aria-label="Redo" title="Redo" disabled={!future.length} onClick={() => history(true)}>
                <Redo2 />
              </button>
              <b>
                {size.cols} × {size.rows}
              </b>{' '}
              · Snap {SUB_STEP}
            </>
          )}
        </div>
      </div>
      <aside>
        {live ? (
          <>
            <h2>
              {playback?.label ?? 'Live test'} · {speed}×
            </h2>
            <p>{status}</p>
            {playback ? (
              <p>Recorded shutters · Select Live Test for manual control.</p>
            ) : (
              <>
                <h2>Exit shutters</h2>
                {bp.ports.filter(isExit).map((p) => {
                  const shut = closed.includes(p.id);
                  return (
                    <button
                      className="cw-wide"
                      key={p.id}
                      aria-pressed={shut}
                      onClick={() => {
                        simulation.current?.setShutter('bench', p.id, !shut);
                        setClosed(shut ? closed.filter((id) => id !== p.id) : [...closed, p.id]);
                      }}
                    >
                      {p.id} · {shut ? 'Closed' : 'Open'}
                    </button>
                  );
                })}
              </>
            )}
            <p>Return to Build to adjust parts over the last run’s trails.</p>
          </>
        ) : (
          <>
            <div className="cw-row">
              {['Parts', 'Chassis & ports'].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={ports === !!i}
                  onClick={() => {
                    setPorts(!!i);
                    focusPart((i ? bp.ports : bp.fixtures)[0]);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            {ports ? (
              <>
                <label className="cw-field">
                  Chassis
                  <select
                    value={bp.chassis}
                    onChange={(e) => edit({ ...bp, chassis: e.target.value as CabinetBlueprint['chassis'] })}
                  >
                    {Object.keys(CHASSIS).map((k) => (
                      <option key={k} value={k}>
                        {title(k).replace('x', '×')}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="cw-row">
                  <select
                    aria-label="Port"
                    value={port?.id ?? ''}
                    onChange={(e) => focusPart(bp.ports.find((p) => p.id === e.target.value))}
                  >
                    <option value="">Select port</option>
                    {bp.ports.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id} · {p.side} {p.slotCell}
                      </option>
                    ))}
                  </select>
                  <button onClick={addPort}>
                    <Plus /> Add port
                  </button>
                </div>
                {port && (
                  <>
                    <label className="cw-field">
                      Side
                      <select
                        value={port.side}
                        onChange={(e) => {
                          const side = e.target.value as CabinetPort['side'];
                          changePort({
                            ...port,
                            side,
                            slotCell: Math.min(port.slotCell, (horizontal(side) ? size.cols : size.rows) - 1),
                          });
                        }}
                      >
                        {sides.map((s) => (
                          <option key={s} value={s}>
                            {title(s)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="cw-field">
                      Slot cell
                      <select
                        value={port.slotCell}
                        onChange={(e) => changePort({ ...port, slotCell: Number(e.target.value) })}
                      >
                        {slots(bp)
                          .filter((s) => s.side === port.side)
                          .map((s) => (
                            <option key={s.slotCell}>{s.slotCell}</option>
                          ))}
                      </select>
                    </label>
                    <label className="cw-field">
                      Width
                      <input
                        type="range"
                        min={20}
                        max={horizontal(port.side) ? size.width : size.height}
                        value={port.width}
                        onChange={(e) => changePort({ ...port, width: Number(e.target.value) })}
                      />
                      {port.width}
                    </label>
                    <label className="cw-field">
                      Kind
                      <select
                        value={port.kind}
                        onChange={(e) => changePort({ ...port, kind: e.target.value as CabinetPort['kind'] })}
                      >
                        {portKinds.map((k) => (
                          <option key={k} value={k}>
                            {title(k)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="cw-field">
                      Product
                      <select
                        value={port.product ?? ''}
                        onChange={(e) =>
                          changePort({
                            ...port,
                            product: (e.target.value || undefined) as CabinetPort['product'],
                          })
                        }
                      >
                        <option value="">None</option>
                        {Object.keys(MATERIALS).map((k) => (
                          <option key={k} value={k}>
                            {title(k)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button onClick={remove}>
                      <Trash2 /> Remove port
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <h2>Free parts</h2>
                <div className="cw-parts">
                  {parts.map((part) => {
                    const [kind, Icon] = part;
                    return (
                      <button key={kind} onClick={() => addFixture(part)}>
                        <Icon />
                        {title(kind)}
                      </button>
                    );
                  })}
                </div>
                <select
                  className="cw-wide"
                  aria-label="Fixture"
                  value={fixture?.id ?? ''}
                  onChange={(e) => focusPart(bp.fixtures.find((f) => f.id === e.target.value))}
                >
                  <option value="">Select a fixture</option>
                  {bp.fixtures.map((f) => (
                    <option key={f.id} value={f.id}>
                      {title(f.kind)} · {f.id}
                    </option>
                  ))}
                </select>
                {fixture && (
                  <>
                    <div className="cw-row">
                      <button onClick={() => rotate(-1)}>
                        <RotateCcw /> Q
                      </button>
                      <b>{Math.round(((fixture.angle ?? 0) * 180) / Math.PI)}°</b>
                      <button onClick={() => rotate(1)}>
                        <RotateCw /> E
                      </button>
                      <button onClick={remove}>
                        <Trash2 /> Delete
                      </button>
                    </div>
                    {slider('width', fixture.width, 10, Math.max(size.width, size.height))}
                    {['magnet', 'fan', 'conveyor'].includes(fixture.kind) &&
                      slider(
                        'strength',
                        fixture.strength ?? (fixture.kind === 'conveyor' ? 120 : 600),
                        -1200,
                        1200,
                      )}
                    {fixture.kind === 'pressure_switch' && (
                      <>
                        {slider('press', fixture.press ?? 1, 1, 30)}
                        {slider('release', fixture.release ?? 0, 0, 29)}
                      </>
                    )}
                    {fixture.kind === 'cam_hammer' && slider('stroke', fixture.stroke ?? 80, 0, size.height)}
                    {fixture.kind === 'input_gate' && (
                      <label className="cw-field">
                        Signal
                        <select
                          value={fixture.signal ?? ''}
                          onChange={(e) =>
                            edit(replace(bp, { ...fixture, signal: e.target.value || undefined }))
                          }
                        >
                          <option value="">Unwired</option>
                          {bp.fixtures
                            .filter((f) => f.kind === 'pressure_switch')
                            .map((f) => (
                              <option key={f.id}>{f.id}</option>
                            ))}
                        </select>
                      </label>
                    )}
                    {!fixtureFits(bp, fixture) && (
                      <button
                        onClick={() =>
                          edit(replace(bp, { ...fixture, x: size.width / 2, y: size.height / 2 }))
                        }
                      >
                        Center fixture
                      </button>
                    )}
                  </>
                )}
              </>
            )}
            <h2>Test feed</h2>
            <div className="cw-row">
              {feeds.map((k) => (
                <button
                  key={k}
                  aria-pressed={bp.feed.includes(k)}
                  onClick={() =>
                    edit({
                      ...bp,
                      feed: bp.feed.includes(k) ? bp.feed.filter((m) => m !== k) : [...bp.feed, k],
                    })
                  }
                >
                  <i style={{ background: colors[k] }} />
                  {title(k)}
                </button>
              ))}
            </div>
          </>
        )}
        <h2>Bench certification</h2>
        <div className="cw-row">
          <button disabled={!canTest} onClick={() => test('brass')}>
            Certify Brass (8×)
          </button>
          <button disabled={!canTest} onClick={() => test('gold')}>
            Certify Gold (8×)
          </button>
        </div>
        <button
          className="cw-wide"
          disabled={!ready || !!invalid || !failureProfile?.length}
          onClick={() => test('replay')}
        >
          Replay Wall Failure
        </button>
        <div aria-live="polite">
          {report && <p>{report}</p>}
          {certs.brass && <SpecPlate result={certs.brass} gold={false} />}
          {certs.gold && <SpecPlate result={certs.gold} gold />}
        </div>
      </aside>
      <footer role="status" className={invalid || hint || missing ? 'cw-warning' : ''}>
        {invalid ||
          hint ||
          missing ||
          (live
            ? playback
              ? 'Review the test or return to Build.'
              : 'Toggle exit shutters to test for jams.'
            : 'Drag to move · Shift for 5-unit steps · Q / E to rotate · Delete to remove')}
      </footer>
    </main>
  );
}

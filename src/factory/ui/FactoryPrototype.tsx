import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Maximize, Pause, Play, RotateCcw, StepForward, Wrench } from 'lucide-react';
import { initRapier } from '../../engine/simulation';
import { FactorySimulation, type FactorySnapshot } from '../factorySimulation';
import {
  GEODE_CRUSHER_CHIMNEY,
  MAG_SORTER_POCKET,
  MILESTONE_0_WALL,
  RUBBER_KILN_BENCH,
  STALL_SAFE_SORTER_BENCH,
} from '../presets';
import { balances, CHASSIS, FIXED_DT, type CabinetBlueprint, type FactoryWall } from '../types';
import { isExit } from '../chassisGeometry';
import { runBenchFailureProfile, runBrassCertification, runGoldCertification } from '../certification';
import { fitView, paintFactory, type Camera } from './factoryRenderer';
import './FactoryPrototype.css';

function bench(blueprint: CabinetBlueprint, intervalTicks = 60): FactoryWall {
  return {
    cabinets: [{ id: 'bench', x: 0, y: 0, blueprint }],
    spawners: [{ cabinetId: 'bench', intervalTicks }],
  };
}
const presets = [
  { name: '4-Cabinet Wall', wall: MILESTONE_0_WALL },
  { name: 'Stall-Safe Bench', wall: bench(STALL_SAFE_SORTER_BENCH) },
  { name: 'Pocket 6×6 Sorter', wall: bench(MAG_SORTER_POCKET) },
  { name: 'Chimney Crusher', wall: bench(GEODE_CRUSHER_CHIMNEY, 120) },
  { name: 'Rubber Kiln', wall: bench(RUBBER_KILN_BENCH) },
];
type Cabinet = FactorySnapshot['cabinets'][number];
type Props = { onBack: () => void };

export default function FactoryPrototype({ onBack }: Props) {
  const [preset, setPreset] = useState(0);
  const [generation, reset] = useState(0);
  const [simulation, setSimulation] = useState<FactorySimulation>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let disposed = false,
      sim: FactorySimulation | undefined;
    void initRapier()
      .then(() => {
        if (disposed) return;
        // Apply the wall schedule in the viewer so manual overrides persist.
        sim = new FactorySimulation({ ...presets[preset].wall, closures: [] });
        setSimulation(sim);
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      sim?.destroy();
    };
  }, [preset, generation]);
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
      sim={simulation}
      preset={preset}
      onBack={onBack}
      restart={(index) => {
        setSimulation(undefined);
        setPreset(index);
        reset((g) => g + 1);
      }}
    />
  );
}

function Workshop({
  sim,
  preset,
  onBack,
  restart,
}: Props & { sim: FactorySimulation; preset: number; restart: (index: number) => void }) {
  const [snapshot, show] = useState(() => sim.getSnapshot());
  const [selected, select] = useState(0);
  const cabinet = snapshot.cabinets[selected];
  const [playing, play] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [auto, setAuto] = useState(true);
  const [lastDrain, setLastDrain] = useState<string>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<Camera | null>(null);
  const drag = useRef<{ x: number; y: number; start: Camera } | null>(null);
  const schedule = presets[preset].wall.closures?.[0];
  const frame = useRef(snapshot);

  function refresh() {
    frame.current = sim.getSnapshot();
    show(frame.current);
  }
  const advance = useCallback(
    (tick: number) => {
      if (auto && schedule)
        sim.setShutter(
          schedule.cabinetId,
          schedule.portId,
          tick % schedule.period >= schedule.period - schedule.duration,
        );
      sim.step();
    },
    [auto, schedule, sim],
  );

  useEffect(() => {
    const board = canvas.current!;
    const observer = new ResizeObserver(() => {
      camera.current = null;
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
    function animate(now: number) {
      if (playing) {
        elapsed += (Math.min(100, now - last) * speed) / 1000;
        let tick = frame.current.tick;
        while (elapsed >= FIXED_DT) {
          advance(tick++);
          elapsed -= FIXED_DT;
        }
        if (tick !== frame.current.tick) frame.current = sim.getSnapshot();
        if (now - displayed >= 80) {
          show(frame.current);
          displayed = now;
        }
      }
      last = now;
      camera.current ??= fitView(board, frame.current);
      if (frame.current !== painted || camera.current !== lastCamera) {
        paintFactory(board, frame.current, camera.current, cabinet.id);
        painted = frame.current;
        lastCamera = camera.current;
      }
      raf = requestAnimationFrame(animate);
    }
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [sim, playing, speed, cabinet.id, advance]);

  const s = snapshot;
  return (
    <main className="factory-lab">
      <header className="frosted-pill">
        <button onClick={onBack} aria-label="Back to Menu" title="Back to Menu">
          <ArrowLeft /> Menu
        </button>
        <select aria-label="Factory preset" value={preset} onChange={(e) => restart(Number(e.target.value))}>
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
              play(!playing);
              refresh();
            }}
            aria-label={playing ? 'Pause' : 'Play'}
            title={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause /> : <Play />}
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
        <div className="factory-stats">
          <span>Tick {s.tick}</span>
          <b>{s.actualRPM.toFixed(1)} RPM</b>
          <span title="Active + Tray + Reserved / Max">
            {s.activeItemCount} + {s.recoveryTray.length} + {s.reservedSlots} / {s.maxActiveItems}
          </span>
        </div>
      </header>
      <div className="factory-board">
        <canvas
          ref={canvas}
          aria-label="Factory wall. Drag to pan, scroll to zoom, click a cabinet to inspect."
          onPointerDown={(e) => {
            if (!camera.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, start: camera.current };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            camera.current = { ...d.start, x: d.start.x + e.clientX - d.x, y: d.start.y + e.clientY - d.y };
          }}
          onPointerCancel={() => (drag.current = null)}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) return;
            const bounds = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - bounds.left - d.start.x) / d.start.scale,
              y = (e.clientY - bounds.top - d.start.y) / d.start.scale;
            const index = s.cabinets.findIndex((c) => {
              const { width, height } = CHASSIS[c.blueprint.chassis];
              return x >= c.x - 24 && x <= c.x + width + 24 && y >= c.y - 24 && y <= c.y + height + 24;
            });
            if (index >= 0) select(index);
          }}
        />
      </div>
      <aside className="frosted-pill">
        <div className="factory-row">
          <h2>
            <Wrench /> Inspector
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
        <section>
          <label>
            <span className="factory-row">
              <b>Supply torque</b>
              {s.supplyTorque.toFixed(1)} Nm · Load {s.loadTorque} Nm
            </span>
            <input
              type="range"
              min="0"
              max="12"
              step=".1"
              value={s.supplyTorque}
              onChange={(e) => {
                sim.supplyTorque = Number(e.target.value);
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
                  <button aria-pressed={auto} onClick={() => setAuto(!auto)}>
                    Auto
                  </button>
                )}
                <button
                  aria-label={p.id + ' shutter'}
                  aria-pressed={cabinet.shutters[p.id]}
                  onClick={() => {
                    if (timed) setAuto(false);
                    sim.setShutter(cabinet.id, p.id, !frame.current.cabinets[selected].shutters[p.id]);
                    refresh();
                  }}
                >
                  {cabinet.shutters[p.id] ? 'Closed' : 'Open'}
                </button>
              </div>
            );
          })}
        </section>
        <Tests key={cabinet.id} sim={sim} cabinet={cabinet} tick={s.tick} />
        <Ledger cabinet={cabinet} />
        <section>
          <div className="factory-row">
            <h2>Recovery tray</h2>
            <b>{s.recoveryTray.length} items</b>
          </div>
          <p>{counts(s.recoveryTray) || 'Empty'}</p>
          <button
            className="wide"
            onClick={() => {
              const start = frame.current.recoveryTray.length;
              sim.drainCabinetToRecoveryTray(cabinet.id);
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
      </aside>
      <footer>Drag to pan · Scroll to zoom · Select a cabinet to inspect</footer>
    </main>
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

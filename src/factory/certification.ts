import { FactorySimulation } from './factorySimulation';
import {
  balances,
  FIXED_DT,
  type CabinetBlueprint,
  type FactoryItemKind as Kind,
  type FailureProfile,
} from './types';

export interface CertificationConfig {
  seed?: number;
  warmupSec?: number;
  measurementSec?: number;
  drainSec?: number;
  intervalTicks?: number;
  closedSec?: number;
  openSec?: number;
  recoverySec?: number;
  rpm?: number;
}
const ticks = (sec: number) => Math.round(sec / FIXED_DT);
const products = (kind: Kind) => (kind === 'raw_geode' ? 3 : 1);

function profileFor(bp: CabinetBlueprint, cfg: CertificationConfig, gold: boolean) {
  let seed = cfg.seed ?? 73;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const ports = bp.ports.filter((p) => p.kind === 'exit_throat');
  if (!bp.feed.length || !ports.length) throw new RangeError('Certification needs feed and product exits');
  const warmup = ticks(cfg.warmupSec ?? (gold ? 60 : 4));
  const closed = ticks(cfg.closedSec ?? 15),
    open = ticks(cfg.openSec ?? 20);
  const end = warmup + (gold ? 3 * (closed + open) : ticks(cfg.measurementSec ?? 24));
  const interval = cfg.intervalTicks ?? (gold ? 200 : bp.feed.includes('raw_geode') ? 120 : 48);
  if (
    ![warmup, end, interval, closed, open, ticks(cfg.drainSec ?? 8)].every(Number.isSafeInteger) ||
    warmup < 0 ||
    interval < 1 ||
    end <= warmup ||
    closed < 1 ||
    open < 1 ||
    (cfg.drainSec ?? 8) < 0
  )
    throw new RangeError('Invalid certification timing');
  const profile: FailureProfile = [];
  let next = 0,
    index = 0;
  for (let t = 0; t < end + ticks(cfg.drainSec ?? 8); t++) {
    const stalled = gold && t >= warmup && t < end && (t - warmup) % (closed + open) < closed;
    const shutters = Object.fromEntries(ports.map((p) => [p.id, stalled]));
    const arrivals: Kind[] = [];
    if (t === next && t < end) {
      arrivals.push(bp.feed[index % bp.feed.length]);
      // Alternate a steady stream with closely spaced pairs and feed interruptions.
      const pattern = index++ % 10;
      const burst = Math.max(1, Math.round(interval * (0.46 + random() * 0.1)));
      next += gold ? interval : pattern === 4 ? burst : pattern === 7 ? interval * 2 : interval;
    }
    profile.push({ arrivals, shutters, rpm: cfg.rpm ?? 60 });
  }
  return { profile, warmup, end };
}

function run(
  bp: CabinetBlueprint,
  profile: FailureProfile,
  warmup: number,
  end: number,
  recoveryTicks?: number,
) {
  const sim = new FactorySimulation(bp);
  const deliveries: ReturnType<typeof sim.getSnapshot>['deliveries'] = [];
  const recoveries: { tick: number; elapsed?: number }[] = [];
  const pilots = new Set<string>();
  let expected = 0,
    measured = 0,
    wrong = 0,
    peakLoad = 0;
  let previous: Record<string, boolean> = {};
  let pending: { tick: number; elapsed?: number } | undefined;
  let gateClosedTicks = 0;
  try {
    for (const [t, frame] of profile.entries()) {
      // Frames already record the sagged shaft speed.
      sim.supplyTorque = Math.max(sim.supplyTorque, sim.loadTorque);
      sim.baseRPM = frame.rpm;
      for (const [id, closed] of Object.entries(frame.shutters)) sim.setShutter('bench', id, closed);
      if (Object.values(previous).some(Boolean) && !Object.values(frame.shutters).some(Boolean)) {
        pending = { tick: t };
        recoveries.push(pending);
      }
      previous = frame.shutters;
      for (const k of frame.arrivals) {
        expected += products(typeof k === 'string' ? k : k.kind);
        if (typeof k === 'string') sim.offer('bench', k);
        else sim.offerArrival('bench', k);
      }
      sim.step();
      const a = sim.benchObservation('bench');
      pilots.add(a.pilot);
      if (a.gateClosed) gateClosedTicks++;
      peakLoad = Math.max(peakLoad, sim.loadTorque);
      for (const d of a.deliveries) {
        deliveries.push(d);
        const port = bp.ports.find((p) => p.id === d.portId);
        if (port?.kind !== 'exit_throat' || port.product !== d.kind) wrong++;
        else if (t >= warmup && t < end) measured++;
        if (
          pending &&
          port?.product === d.kind &&
          !a.stock.some((born) => born < pending!.tick) &&
          !a.gateClosed
        ) {
          pending.elapsed = t + 1 - pending.tick;
          pending = undefined;
        }
      }
    }
    const snapshot = sim.getSnapshot(),
      ledger = snapshot.cabinets[0].ledger;
    const productiveYield = (deliveries.length - wrong) / Math.max(1, expected);
    const conserved = balances(ledger);
    const passed =
      conserved &&
      measured > 0 &&
      !wrong &&
      !snapshot.activeItemCount &&
      !pilots.has('jammed') &&
      productiveYield >= (recoveryTicks === undefined ? 1 : 0.85) &&
      (recoveryTicks === undefined ||
        (recoveries.length === 3 &&
          recoveries.every((r) => r.elapsed !== undefined && r.elapsed <= recoveryTicks)));
    return {
      passed,
      conserved,
      productiveYield,
      wrong,
      ledger,
      snapshot,
      deliveries,
      profile,
      recoveries,
      gateClosedTicks,
      pilots: [...pilots],
      peakLoad,
      testedPerMinute: (measured * 3600) / Math.max(1, end - warmup),
    };
  } finally {
    sim.destroy();
  }
}
export function runBrassCertification(bp: CabinetBlueprint, cfg: CertificationConfig = {}) {
  const { profile, warmup, end } = profileFor(bp, cfg, false);
  return run(bp, profile, warmup, end);
}
export function runGoldCertification(bp: CabinetBlueprint, cfg: CertificationConfig = {}) {
  const { profile, warmup, end } = profileFor(bp, cfg, true);
  const control = run(
    bp,
    profile.map((f) => ({ ...f, shutters: {} })),
    warmup,
    end,
  );
  const ports = bp.ports.filter((p) => p.kind === 'exit_throat');
  const closed = ticks(cfg.closedSec ?? 15),
    open = ticks(cfg.openSec ?? 20);
  const deadline = Math.min(open, ticks(cfg.recoverySec ?? 20));
  function trial(blocked: string[]) {
    const frames = profile.map((f) => ({
      ...f,
      shutters: Object.fromEntries(blocked.map((id) => [id, f.shutters[id]])),
    }));
    const result = run(bp, frames, warmup, end, deadline);
    const windows = result.recoveries.flatMap(({ tick }) =>
      ports.map((port) => {
        const finish = tick + deadline;
        function ratio(start: number) {
          const count = (r: typeof result) =>
            r.deliveries.filter(
              (d) => d.portId === port.id && d.kind === port.product && d.tick > start && d.tick <= finish,
            ).length;
          const nominal = count(control);
          return nominal ? count(result) / nominal : 0;
        }
        return {
          port: port.id,
          tick,
          yieldRatio: ratio(tick - closed),
          flowRatio: ratio(finish - Math.min(deadline, ticks(10))),
        };
      }),
    );
    return {
      ...result,
      blocked,
      windows,
      passed:
        control.passed && result.passed && windows.every((w) => w.yieldRatio >= 0.85 && w.flowRatio >= 0.85),
    };
  }
  const combined = trial(ports.map((p) => p.id));
  const individual = ports.length > 1 ? ports.map((p) => trial([p.id])) : [];
  return { ...combined, control, individual, passed: combined.passed && individual.every((t) => t.passed) };
}
export function runBenchFailureProfile(bp: CabinetBlueprint, profile: FailureProfile) {
  return run(bp, profile, 0, profile.length);
}

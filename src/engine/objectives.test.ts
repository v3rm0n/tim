import { beforeAll, describe, expect, it } from 'vitest';
import { part } from '../levels/builders';
import { Objective, RuntimePartState } from '../types/game';
import { ObjectiveTracker } from './objectives';
import { initRapier, PhysicsSimulation } from './simulation';

beforeAll(initRapier);

describe('Objective groups', () => {
  it('follows one mover over distinct surfaces in order, even during repeated contacts', () => {
    const a = part('a', 'steel_ball', 200, 200);
    const b = part('b', 'steel_ball', 400, 200);
    const parts = new Map([[a.id, a], [b.id, b]]);
    const goals = new ObjectiveTracker([{
      kind: 'route', label: 'Path', mover: 'steel_ball', targets: ['chute', 'plank', 'plank'],
    }]);
    goals.visit(a, 'plank', 'early');
    goals.visit(a, 'chute', 'turn');
    goals.visit(b, 'plank', 'second');
    goals.visit(a, 'plank', 'first');
    goals.visit(a, 'plank', 'first');
    expect(goals.step(parts, 1)).toBeUndefined();
    expect(goals.status).toBe('Path 2/3');
    goals.visit(a, 'plank', 'second');
    expect(goals.step(parts, 1)).toBe(a);
  });

  it('requires a working belt between the specified driver and load', () => {
    const motor = { ...part('motor', 'motor', 300, 200), powered: true };
    const wheel = { ...part('wheel', 'gerbil', 300, 400), powered: true };
    const track = { ...part('track', 'conveyor', 600, 400), powered: true };
    const parts = new Map([motor, wheel, track].map(p => [p.id, p]));
    const rules: Objective[] = [{ kind: 'drive', label: 'Drive', driver: 'motor', targets: ['conveyor'] }];
    const belt = { id: 'belt', type: 'belt' as const, fromId: motor.id, toId: track.id };
    const goals = new ObjectiveTracker(rules, [belt]);
    expect(new ObjectiveTracker(rules, [{ ...belt, fromId: wheel.id }]).step(parts, 1)).toBeUndefined();
    expect(goals.step(parts, 1)).toBe(track);
    motor.powered = false;
    expect(goals.step(parts, 1)).toBeUndefined();
    motor.powered = true;
    track.powered = false;
    expect(goals.step(parts, 1)).toBeUndefined();
  });

  it('counts simultaneous targets and restarts the entire hold after a missed tick', () => {
    const a = { ...part('a', 'candle', 200, 300), powered: true };
    const b = { ...part('b', 'candle', 600, 300), powered: true };
    const parts = new Map([[a.id, a], [b.id, b]]);
    const goals = new ObjectiveTracker([{ kind: 'lit', label: 'Lit', targets: ['a', 'b'], holdFor: 1 }]);
    expect(goals.step(parts, 0.9)).toBeUndefined();
    a.powered = false;
    expect(goals.step(parts, 0.1)).toBeUndefined();
    expect(goals.status).toContain('Lit 1/2');
    a.powered = true;
    expect(goals.step(parts, 0.9)).toBeUndefined();
    expect(goals.satisfied).toBe(0);
    expect(goals.step(parts, 0.1)).toBe(b);
    expect(goals.satisfied).toBe(1);
    b.powered = false;
    goals.step(parts, 0.1);
    expect(goals.satisfied).toBe(0);
  });

  it('allows a continuous ten-second motor goal and rejects an empty or missing target', () => {
    const p = { ...part('motor', 'motor', 400, 200), powered: true };
    const parts = new Map([[p.id, p]]);
    for (const targets of [[], ['missing'], ['motor']]) {
      const goals = new ObjectiveTracker([{ kind: 'powered', label: 'Run', targets, holdFor: 10 }]);
      for (let i = 0; i < 599; i++) expect(goals.step(parts, 1 / 60)).toBeUndefined();
      expect(goals.step(parts, 1 / 60)).toBe(targets[0] === 'motor' ? p : undefined);
    }
  });

  it('gives a broken protection rule priority over a simultaneous success in either order', () => {
    const rules: Objective[] = [
      { kind: 'out', targets: ['wax'], label: 'Out' },
      { kind: 'intact', targets: ['air'], label: 'Safe' },
    ];
    const parts = [part('air', 'balloon', 400, 300), part('pin', 'pin', 400, 270),
      part('wax', 'candle', 780, 400), part('fan', 'fan', 600, 360)];
    for (const order of [rules, [...rules].reverse()]) {
      const sim = new PhysicsSimulation(parts, [], order);
      try {
        sim.step();
        expect(sim.objectives?.failure).toMatch(/balloon popped/);
        expect(sim.getStates()[2].powered).toBe(false);
        for (let n = 0; n < 180; n++) sim.step();
        expect(sim.isWon()).toBe(false);
        expect(sim.drainSounds().some(ev => ev.type === 'goal_win')).toBe(false);
      } finally { sim.destroy(); }
    }
  });

  it('does not let a bell or marked sensor bypass the basket, and celebrates only once', () => {
    const parts = [part('lamp', 'laser', 100, 220), part('cell', 'sensor', 300, 220, { isGoal: true }),
      part('bell', 'bell', 540, 220), part('ball', 'steel_ball', 860, 160), part('cup', 'basket', 860, 480)];
    const sim = new PhysicsSimulation(parts, [{ id: 'w', type: 'wire', fromId: 'cell', toId: 'bell' }], [
      { kind: 'rung', label: 'Bell', targets: ['bell'] },
      { kind: 'triggered', label: 'Beam', targets: ['cell'] },
      { kind: 'filled', label: 'Basket', targets: ['cup'] },
    ]);
    try {
      sim.step();
      sim.step();
      expect(sim.getStates()[2].goalTriggered).toBe(true);
      expect(sim.isWon()).toBe(false);
      for (let i = 0; i < 180; i++) sim.step();
      expect(sim.isWon()).toBe(true);
      expect(sim.drainSounds().filter(ev => ev.type === 'goal_win')).toHaveLength(1);
    } finally { sim.destroy(); }
  });

  it('only opens the chosen frame edge for the named mover', () => {
    const parts = [part('a', 'steel_ball', 200, 200), part('b', 'steel_ball', 800, 200)];
    for (const edge of ['left', 'bottom'] as const) {
      const sim = new PhysicsSimulation(parts, [], [{ kind: 'exit', edge, targets: ['a'], label: 'Exit' }]);
      try {
        for (let i = 0; i < 160; i++) sim.step();
        const [a, b] = sim.getStates();
        expect(sim.isWon()).toBe(edge === 'bottom');
        expect(a.exited).toBe(edge === 'bottom' ? edge : undefined);
        expect(b.y).toBeLessThan(700);
        expect(b.exited).toBeUndefined();
      } finally { sim.destroy(); }
    }
  });

  it('requires a duration or another task before protection alone can win', () => {
    const p: RuntimePartState = part('wall', 'brick_wall', 440, 360);
    const parts = new Map([[p.id, p]]);
    const goal: Objective = { kind: 'intact', label: 'Protected', targets: ['wall'] };
    expect(new ObjectiveTracker([goal]).step(parts, 1)).toBeUndefined();
    expect(new ObjectiveTracker([{ ...goal, holdFor: 1 }]).step(parts, 1)).toBe(p);
  });

  it('distinguishes a quiet machine from one still burning a timed fuse', () => {
    const wax = part('wax', 'candle', 260, 440);
    const timer = part('timer', 'fuse', 380, 400, { width: 240 });
    const shelf = part('shelf', 'plank', 260, 479, { width: 100 });
    for (const lit of [false, true]) {
      const candle = { ...wax, props: { initiallyPowered: lit } };
      const sim = new PhysicsSimulation([shelf, candle, timer], [], undefined, { detectFailure: true });
      try {
        for (let frame = 0; frame < 150; frame++) sim.step();
        expect(sim.getStates().find(state => state.id === 'timer')?.powered).toBe(lit);
        if (lit) expect(sim.getRunFailure()).toBeUndefined();
        else expect(sim.getRunFailure()?.message).toBe('Nothing is moving.');
      } finally { sim.destroy(); }
    }
  });

  it('recognizes when the only mover a marked bell can accept has popped', () => {
    const air = part('air', 'balloon', 400, 300);
    const pin = part('pin', 'pin', 400, 270);
    const bell = part('bell', 'bell', 900, 200, { acceptBall: 'balloon' });
    const sim = new PhysicsSimulation([air, pin, bell], [], undefined, { detectFailure: true });
    try {
      sim.step();
      expect(sim.getRunFailure()?.message).toBe('A required balloon popped.');
    } finally { sim.destroy(); }
  });
});

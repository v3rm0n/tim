import { beforeAll, describe, expect, it } from 'vitest';
import { part } from '../levels/builders';
import { SPARKS_LEVELS } from '../levels/sparksLevels';
import { PartInstance, RuntimePartState } from '../types/game';
import { advanceFire } from './fire';
import { computeLasers } from './laser';
import { initRapier, PhysicsSimulation } from './simulation';
import { findOverlapPoint } from './geometry';

beforeAll(initRapier);

describe('Flashlight and magnifying glass', () => {
  const lamp = part('lamp', 'flashlight', 140, 240);
  const lens = part('lens', 'magnifier', 480, 240);

  it('previews the focus without heat or signals and respects obstructions on both sides of the lens', () => {
    const preview = computeLasers([lamp, lens], true);
    expect(preview.segments.at(-1)).toMatchObject({ preview: true, focused: true, x2: 620, y2: 240 });
    expect(preview.heat).toEqual([]);
    const sensor = part('cell', 'sensor', 700, 240);
    const on = { ...lamp, powered: true };
    expect(computeLasers([lamp, sensor], true).litSensorIds.size).toBe(0);
    expect(computeLasers([on, sensor]).litSensorIds.has(sensor.id)).toBe(true);
    expect(computeLasers([on, lens]).heat).toEqual([{ x: 620, y: 240 }]);
    for (const x of [300, 560]) {
      const wall = part('brick', 'brick_wall', x, 240, undefined, 90);
      expect(computeLasers([on, lens, wall]).heat).toEqual([]);
      expect(computeLasers([on, lens, { ...wall, broken: true }]).heat).toHaveLength(1);
    }
  });

  it('accepts a reflected laser and lets the wind prevent ignition', () => {
    const beam = computeLasers([part('source', 'laser', 300, 200), part('mirror', 'mirror', 600, 200, undefined, 45),
      part('lens', 'magnifier', 600, 320)]);
    expect(beam.heat[0].y).toBeCloseTo(460);
    const wax = { ...part('wax', 'candle', 600, 500), powered: false };
    const fan = { ...part('fan', 'fan', 500, 460), powered: true };
    advanceFire([wax, fan], 1 / 60, beam.heat);
    expect(wax.powered).toBe(false);
    fan.powered = false;
    advanceFire([fan, wax], 1 / 60, beam.heat);
    expect(wax.powered).toBe(true);
  });

  it('moves the button and beam with the barrel, ignores bezel hits and gives a wire control when attached', () => {
    for (const [x, wired, on] of [[120, false, true], [175, false, false], [120, true, false]] as const) {
      const parts = [lamp, part('ball', 'steel_ball', x, 100), part('switch', 'switch', 560, 320),
        part('shelf', 'plank', 140, 360)];
      const sim = new PhysicsSimulation(parts, wired ? [{ id: 'w', type: 'wire', fromId: 'switch', toId: lamp.id }] : []);
      try {
        expect(sim.getLaserSegments()).toHaveLength(0);
        for (let f = 0; f < 120; f++) sim.step();
        expect(sim.getStates()[0].y).toBeCloseTo(329, 0);
        expect(sim.getStates()[0].powered).toBe(on);
        expect(sim.getLaserSegments().length).toBe(on ? 1 : 0);
        if (on) expect(sim.getLaserSegments()[0].y1).toBeCloseTo(329, 0);
      } finally { sim.destroy(); }
    }
  });
});

describe('Rocket flight', () => {
  const base = [part('ship', 'rocket', 400, 500), part('wax', 'candle', 400, 600)];
  function run(parts: PartInstance[], check: (states: RuntimePartState[], sim: PhysicsSimulation) => void) {
    const sim = new PhysicsSimulation(parts, []);
    try {
      for (let i = 0; i < 240; i++) sim.step();
      check(sim.getStates(), sim);
    } finally { sim.destroy(); }
  }

  it('breaks individual sections once, drops a load, and restores the entire layout on reset', () => {
    const parts = [...base, part('wall', 'brick_wall', 440, 340), part('load', 'steel_ball', 476, 200),
      part('other', 'brick_wall', 650, 200)];
    const saved = JSON.stringify(parts);
    for (let n = 0; n < 2; n++) {
      run(parts, ([ship, , wall, load, other], sim) => {
        expect(ship.spent).toBe(true);
        expect(wall.broken).toBe(true);
        expect(load.y).toBeGreaterThan(600);
        expect(other.broken).toBeFalsy();
        expect(sim.drainSounds().map(e => e.type).filter(e => e === 'launch' || e === 'crumble'))
          .toEqual(['launch', 'crumble']);
      });
      expect(JSON.stringify(parts)).toBe(saved);
    }
  });

  it('stops at a plank and never teleports through to the brick above it', () => {
    run([...base, part('stop', 'plank', 400, 260), part('wall', 'brick_wall', 400, 120)], ([ship, , , wall]) => {
      expect(ship.spent).toBe(true);
      expect(ship.y).toBeGreaterThan(290);
      expect(wall.broken).toBeFalsy();
    });
  });

  it('launches from the position and angle reached while the fuse was burning', () => {
    const parts = [part('ship', 'rocket', 400, 320, undefined, 75),
      part('pad', 'plank', 400, 409, { width: 160 }),
      part('wax', 'candle', 180, 420), part('stand', 'plank', 180, 459, { width: 80 }),
      part('timer', 'fuse', 280, 380, { width: 160 }), part('wall', 'brick_wall', 700, 380, undefined, 90)];
    const sim = new PhysicsSimulation(parts, []);
    try {
      const [ship, , , , , wall] = sim.getStates();
      for (let i = 0; i < 60; i++) sim.step();
      expect(ship.triggered).toBe(false);
      expect(ship.y).toBeCloseTo(380, 0);
      expect(ship.angle).toBeCloseTo(Math.PI / 2, 2);
      for (let i = 0; i < 90; i++) sim.step();
      expect(ship.triggered).toBe(true);
      expect(ship.x).toBeGreaterThan(700);
      expect(ship.y).toBeCloseTo(380, 0);
      expect(wall.broken).toBe(true);
    } finally { sim.destroy(); }
  });

  it('lights another fuse with hot exhaust', () => {
    run([...base, part('fuse', 'fuse', 480, 300)], ([, , fuse]) => expect(fuse.triggered).toBe(true));
  });

  for (const level of SPARKS_LEVELS) {
    it('can build ' + level.title + ' in reverse order and repeat the win', () => {
      const parts = [...level.parts, ...[...level.solutionParts!].reverse()];
      for (const p of parts) expect(findOverlapPoint(p, parts), p.id).toBeNull();
      const times: number[] = [];
      for (let run = 0; run < 2; run++) {
        const sim = new PhysicsSimulation(parts, [...level.links, ...(level.solutionLinks ?? [])], level.objectives);
        try {
          for (let i = 0; i < 720 && !sim.isWon(); i++) sim.step();
          expect(sim.isWon()).toBe(true);
          times.push(sim.getWinTime());
        } finally { sim.destroy(); }
      }
      expect(times[1]).toBe(times[0]);
    });
  }
});

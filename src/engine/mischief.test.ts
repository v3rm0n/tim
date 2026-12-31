import { beforeAll, describe, expect, it } from 'vitest';
import { PartInstance, PartType } from '../types/game';
import { MISCHIEF_LEVELS } from '../levels/mischiefLevels';
import { SANDBOX_EXAMPLES } from '../levels/sandboxExamples';
import { initRapier, PhysicsSimulation } from './simulation';

beforeAll(initRapier);

function part(type: PartType, x: number, y: number, options?: Partial<PartInstance>): PartInstance {
  return { type, id: type, x, y, angle: 0, flipped: false, locked: false, ...options };
}

function simulate(parts: PartInstance[], check: (sim: PhysicsSimulation) => void) {
  const sim = new PhysicsSimulation(parts, []);
  try {
    check(sim);
  } finally {
    sim.destroy();
  }
}

function advance(sim: PhysicsSimulation, frames: number) {
  for (let n = 0; n < frames; n++) sim.step();
}

describe('Mechanical impacts', () => {
  for (const type of ['domino', 'bucket'] as const) {
    it(`starts a wheel on a falling ${type} but ignores a resting one`, () => {
      for (const falling of [false, true]) {
        const rest = type === 'bucket' ? 307 : 308;
        simulate([part('gerbil', 400, 400), part(type, 400, falling ? 160 : rest)], sim => {
          advance(sim, 180);
          expect(sim.getStates()[0].powered).toBe(falling);
        });
      }
    });
  }

  it('only fires from the rear button and cannot punch through a solid stop', () => {
    const glove = part('boxing_glove', 340, 380);
    const wheel = part('gerbil', 540, 380);
    simulate([glove, wheel, part('steel_ball', 380, 100)], sim => {
      advance(sim, 150);
      expect(sim.drainSounds().some(e => e.type === 'punch')).toBe(false);
      expect(sim.getStates()[1].powered).toBe(false);
    });
    for (const blocked of [true, false]) {
      const wall = part('plank', 440, 380, { angle: Math.PI / 2, props: { width: 180 } });
      simulate([glove, wheel, part('steel_ball', 280, 100), ...(blocked ? [wall] : [])], sim => {
        advance(sim, 180);
        expect(sim.drainSounds().filter(e => e.type === 'punch')).toHaveLength(1);
        expect(sim.getStates()[0].animProgress).toBe(0);
        expect(sim.getStates()[1].powered).toBe(!blocked);
      });
    }
  });

  it('uses the moving fist on a flipped glove and respects strike-only bells', () => {
    for (const marked of [false, true]) {
      simulate([
        part('boxing_glove', 580, 400, { flipped: true }), part('steel_ball', 640, 200),
        part('bell', 420, 400, { props: marked ? { acceptBall: 'rubber_ball' } : undefined }),
      ], sim => {
        advance(sim, 120);
        expect(sim.isWon()).toBe(!marked);
      });
    }
  });

  it('passes a punch to a second button regardless of build order', () => {
    const example = SANDBOX_EXAMPLES.find(e => e.name === 'Knock-on')!;
    for (const parts of [example.parts, [...example.parts].reverse()]) {
      simulate(parts, sim => {
        for (let n = 0; n < 300 && !sim.isWon(); n++) sim.step();
        const actions = sim.drainSounds().map(e => e.type).filter(e =>
          ['punch', 'puff', 'rebound', 'goal_win'].includes(e));
        expect(actions).toEqual(['punch', 'puff', 'rebound', 'goal_win']);
      });
    }
  });
});

describe('Bellows', () => {
  it('gives a windmill one short pulse when a rising balloon holds the paddle', () => {
    simulate([part('bellows', 340, 360), part('balloon', 280, 540), part('windmill', 520, 360)], sim => {
      let powered = 0;
      for (let frame = 0; frame < 300; frame++) {
        sim.step();
        const [pump, , mill] = sim.getStates();
        if (mill.powered) powered++;
        expect(mill.powered).toBe(pump.powered);
      }
      expect(powered).toBeGreaterThan(10);
      expect(powered).toBeLessThan(17);
      expect(sim.drainSounds().filter(e => e.type === 'puff')).toHaveLength(1);
    });
  });

  it('pushes a balloon in front of the nozzle and leaves one behind it alone', () => {
    simulate([part('bellows', 500, 300), part('steel_ball', 440, 160),
      part('balloon', 640, 350), part('balloon', 340, 350, { id: 'back' })], sim => {
      advance(sim, 100);
      expect(sim.getStates()[2].x).toBeGreaterThan(700);
      expect(sim.getStates()[3].x).toBeCloseTo(340);
    });
  });
});

describe('Trampoline', () => {
  it('builds height on repeated landings and cuts the starter line on bounce three', () => {
    const level = MISCHIEF_LEVELS[0];
    const sim = new PhysicsSimulation([...level.parts, ...level.solutionParts!], level.links);
    try {
      advance(sim, 270);
      const events = sim.drainSounds();
      const jumps = events.filter(e => e.type === 'rebound');
      expect(jumps).toHaveLength(3);
      expect(jumps[2].speed).toBeGreaterThan(jumps[1].speed);
      expect(jumps[1].speed).toBeGreaterThan(jumps[0].speed);
      expect(events.findIndex(e => e.type === 'snip')).toBeGreaterThan(events.indexOf(jumps[2]));
    } finally { sim.destroy(); }
  });

  it('does not launch a ball that hits the underside', () => {
    simulate([part('trampoline', 300, 360, { angle: Math.PI }), part('steel_ball', 300, 120)], sim => {
      advance(sim, 240);
      expect(sim.drainSounds().some(e => e.type === 'rebound')).toBe(false);
    });
  });
});

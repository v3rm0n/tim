import { beforeAll, describe, expect, it } from 'vitest';
import { PartInstance, PartLink, PartType } from '../types/game';
import { SANDBOX_EXAMPLES } from '../levels/sandboxExamples';
import { CAMPAIGN_LEVELS } from '../levels/campaignLevels';
import { GEAR_TEETH } from './drives';
import { clampToBoard, partFits, findOverlapPoint, getLinkPortPos, maxPartLength } from './geometry';
import { compatibleLinks } from './linkTargets';
import { ropePath } from './rope';
import { initRapier, PhysicsSimulation } from './simulation';

beforeAll(initRapier);

function part(type: PartType, x: number, y: number, id: string = type): PartInstance {
  return { type, x, y, id, flipped: false, locked: false, angle: 0 };
}

function belt(fromId: string, toId: string): PartLink {
  return { id: fromId + toId, type: 'belt', fromId, toId };
}

function simulate(parts: PartInstance[], links: PartLink[], check: (sim: PhysicsSimulation) => void) {
  const sim = new PhysicsSimulation(parts, links);
  try {
    check(sim);
  } finally {
    sim.destroy();
  }
}

function advance(sim: PhysicsSimulation, frames: number) {
  for (let n = 0; n < frames; n++) sim.step();
}

describe('Sandbox machines', () => {
  it('resizes a plank along its own axis and keeps the ends inside the frame', () => {
    const plank = part('plank', 520, 380);
    const neighbor = part('plank', 760, 380, 'neighbor');
    expect(maxPartLength(plank, [plank, neighbor])).toBe(300);
    const ramp = { ...plank, angle: Math.PI / 6 };
    const max = maxPartLength(ramp, [neighbor]);
    expect(max).toBeGreaterThan(300);
    expect(partFits({ ...ramp, props: { width: max } }, [neighbor])).toBe(true);
    expect(partFits({ ...ramp, props: { width: max + 20 } }, [neighbor])).toBe(false);
    const upright = { ...plank, y: 80, angle: Math.PI / 2, props: { width: 400 } };
    expect(clampToBoard(upright, true).y).toBe(224);
  });

  it('supports a ball on the extended end of a plank', () => {
    const shelf = { ...part('plank', 600, 440), props: { width: 620 } };
    simulate([shelf, part('steel_ball', 360, 280)], [], sim => {
      advance(sim, 150);
      const [, ball] = sim.getStates();
      expect(ball.x).toBeCloseTo(360, 0);
      expect(ball.y).toBeCloseTo(403, 0);
    });
  });

  it('limits both ends of a resized conveyor at the frame and adjacent parts', () => {
    const conveyor = part('conveyor', 160, 360);
    expect(maxPartLength(conveyor, [conveyor])).toBe(260);
    const upright = { ...conveyor, angle: Math.PI / 2 };
    expect(maxPartLength(upright, [])).toBe(660);
    const obstacle = part('steel_ball', 160, 500);
    const max = maxPartLength(upright, [obstacle]);
    expect(max).toBe(240);
    expect(partFits({ ...upright, props: { width: max } }, [obstacle])).toBe(true);
    expect(partFits({ ...upright, props: { width: max + 20 } }, [obstacle])).toBe(false);
    expect(clampToBoard({ ...upright, y: 80, props: { width: 400 } }).y).toBe(224);
  });

  it('attaches the drive to the correct axle at any length and angle', () => {
    for (const width of [100, 184, 320, 620]) {
      for (const flipped of [false, true]) {
        const c = { ...part('conveyor', 500, 300), props: { width }, angle: Math.PI / 6, flipped };
        const port = getLinkPortPos(c, 'belt');
        const offset = (flipped ? 1 : -1) * (width / 2 - 18);
        expect(port.x).toBeCloseTo(c.x + offset * Math.cos(c.angle));
        expect(port.y).toBeCloseTo(c.y + offset * Math.sin(c.angle));
      }
    }
  });

  it('carries a ball on the extended surface even with both pieces locked for editing', () => {
    const conveyor = { ...part('conveyor', 600, 440), props: { width: 620 }, locked: true };
    const ball = { ...part('steel_ball', 360, 320), locked: true };
    simulate([conveyor, ball, part('motor', 300, 180)], [belt('motor', 'conveyor')], sim => {
      advance(sim, 100);
      const [, moving] = sim.getStates();
      expect(moving.x).toBeGreaterThan(500);
      expect(moving.y).toBeCloseTo(397, -1);
    });
  });

  for (const { name, parts, links } of SANDBOX_EXAMPLES) {
    it(`${name} is buildable and completes without mutating its saved layout`, () => {
      for (const p of parts) expect(findOverlapPoint(p, parts), p.id).toBeNull();
      expect(compatibleLinks(parts, links)).toEqual(links);
      const original = JSON.stringify({ parts, links });
      simulate(parts, links, sim => {
        advance(sim, 360);
        expect(sim.isWon()).toBe(true);
      });
      expect(JSON.stringify({ parts, links })).toBe(original);
    });
  }

  it('runs both sides of Chain reaction before releasing the last steel ball', () => {
    const { parts, links } = SANDBOX_EXAMPLES.find(example => example.name === 'Chain reaction')!;
    simulate(parts, links, sim => {
      const state = (id: string) => sim.getStates().find(p => p.id === id)!;
      advance(sim, 60);
      expect(state('sensor').triggered).toBe(true);
      expect(state('balloon').popped).toBe(true);
      expect(state('release').triggered).toBe(true);
      expect(state('belt').powered).toBe(false);
      advance(sim, 135);
      expect(state('switch').triggered).toBe(true);
      expect(state('belt').powered).toBe(true);
      expect(state('gate').triggered).toBe(false);
      advance(sim, 165);
      expect(state('bucket').triggered).toBe(true);
      expect(state('gate').triggered).toBe(true);
      expect(state('goal').goalTriggered).toBe(true);
    });
  });

  it('carries switched airflow through a belt and meshed gears regardless of build order', () => {
    const parts = [
      part('conveyor', 800, 500), part('gear', 680, 240, 'second'), part('gear', 600, 240, 'first'),
      part('windmill', 380, 240), part('fan', 200, 240), part('switch', 220, 500), part('steel_ball', 220, 350),
    ];
    const links: PartLink[] = [
      belt('second', 'conveyor'), belt('windmill', 'first'),
      { id: 'power', type: 'wire', fromId: 'switch', toId: 'fan' },
    ];
    simulate(parts, links, sim => {
      const [conveyor, second, first, mill] = sim.getStates();
      advance(sim, 10);
      expect([conveyor, second, first, mill].some(p => p.powered)).toBe(false);
      advance(sim, 90);
      expect([conveyor, second, first, mill].every(p => p.powered)).toBe(true);
      expect(conveyor.flipped).toBe(true);
      expect(first.spinAngle! + second.spinAngle!).toBeCloseTo(Math.PI / GEAR_TEETH);
    });
  });

  it('stops out of the airflow and reverses the output when the mill is flipped', () => {
    const { parts, links } = SANDBOX_EXAMPLES[0];
    for (const flip of ['fan', 'windmill']) {
      simulate(parts.map(p => ({ ...p, flipped: p.type === flip })), links, sim => {
        advance(sim, 25);
        const conveyor = sim.getStates().find(p => p.type === 'conveyor')!;
        expect(conveyor.powered).toBe(flip === 'windmill');
        if (conveyor.powered) expect(conveyor.flipped).toBe(true);
      });
    }
  });

  it('leaves separated gears idle and stalls opposing drives', () => {
    const { parts, links } = SANDBOX_EXAMPLES[1];
    simulate(parts.map(p => p.id === 'input' ? { ...p, x: p.x - 20 } : p), links, sim => {
      advance(sim, 10);
      expect(sim.getStates().find(p => p.id === 'output')?.powered).toBe(false);
    });
    simulate(parts, [...links, belt('motor', 'output')], sim => {
      advance(sim, 10);
      expect(sim.getStates().some(p => p.type === 'gear' && p.powered)).toBe(false);
    });
  });
});

describe('Gerbil wheel', () => {
  const wheel = { ...part('gerbil', 320, 320), flipped: true };
  const beltDrive = [belt('gerbil', 'gear'), belt('gear', 'conveyor')];
  const train = [wheel, part('gear', 540, 300), part('conveyor', 720, 440)];

  for (const type of ['steel_ball', 'rubber_ball'] as const) {
    it(`starts on a ${type} strike, stays awake and reverses the drive`, () => {
      simulate([...train, part(type, 280, 100)], beltDrive, sim => {
        advance(sim, 15);
        const [runner, gear, conveyor, ball] = sim.getStates();
        expect(runner.powered || gear.powered || conveyor.powered).toBe(false);
        advance(sim, 200);
        expect(Math.hypot(ball.x - runner.x, ball.y - runner.y)).toBeGreaterThan(100);
        expect(runner.spinAngle).toBeLessThan(0);
        expect(gear).toMatchObject({ flipped: true, powered: true });
        expect(conveyor).toMatchObject({ flipped: true, powered: true });
        expect(sim.drainSounds().filter(s => s.type === 'switch_click')).toHaveLength(1);
      });
    });
  }

  it('ignores a near miss, a resting domino and a rising balloon', () => {
    for (const p of [part('steel_ball', 420, 100), part('domino', 320, 228), part('balloon', 320, 560)]) {
      simulate([...train, p], beltDrive, sim => {
        advance(sim, 240);
        expect(sim.getStates().slice(0, 3).every(s => !s.powered && !s.spinAngle)).toBe(true);
      });
    }
  });
});

describe('Bucket suspension', () => {
  const bucket = { ...part('bucket', 500, 300), locked: true };
  const pulley = part('pulley', 500, 120);
  const hanger: PartLink = { id: 'hang', type: 'rope', fromId: 'pulley', toId: 'bucket' };

  it('drops onto a shelf even when locked for editing', () => {
    simulate([bucket, part('plank', 500, 540)], [], sim => {
      advance(sim, 120);
      expect(sim.getStates()[0].y).toBeCloseTo(498, 0);
    });
  });

  it('swings from the handle when hung off center', () => {
    simulate([{ ...bucket, x: 620 }, pulley], [hanger], sim => {
      advance(sim, 50);
      const moving = sim.getStates()[0];
      expect(moving.x).toBeLessThan(560);
      expect(moving.y).toBeGreaterThan(bucket.y);
      expect(sim.getRopes().get('hang')?.points.at(-1)).toEqual(getLinkPortPos(moving, 'rope'));
    });
  });

  it('keeps the handle tied to the falling end when a suspension is cut', () => {
    simulate([bucket, pulley, part('scissors', 480, 200), part('steel_ball', 440, 80)], [hanger], sim => {
      advance(sim, 15);
      expect(sim.getStates()[0].y).toBeCloseTo(bucket.y, 0);
      advance(sim, 110);
      const fallen = sim.getStates()[0];
      expect(fallen.y).toBeGreaterThan(600);
      expect(sim.getRopes().get('hang')?.tail?.[0]).toEqual(getLinkPortPos(fallen, 'rope'));
    });
  });

  it('only pulls a counterweight line as far as the shelf allows', () => {
    const level = CAMPAIGN_LEVELS.find(l => l.slug === 'counterweight')!;
    const parts = level.parts.filter(p => ['trapdoor', 'bucket', 'pulley'].includes(p.type));
    simulate([...parts, part('plank', 500, 620), part('steel_ball', 500, 400)], level.solutionLinks!, sim => {
      advance(sim, 180);
      const door = sim.getStates().find(p => p.type === 'trapdoor')!;
      expect(door.animProgress).toBeGreaterThan(0.05);
      expect(door.animProgress).toBeLessThan(0.5);
    });
  });
});

describe('Hanging loads and scissors', () => {
  const anchor = part('pulley', 500, 140);
  const bucket = part('bucket', 500, 425);
  const cord: PartLink = { id: 'tether', type: 'rope', fromId: anchor.id, toId: bucket.id };

  it('maintains a pendulum radius and transfers momentum through a cut', () => {
    const start = { ...bucket, x: 360 };
    const r = Math.hypot(140, 220);
    simulate([anchor, start], [cord], sim => {
      const load = sim.getStates()[1];
      for (let i = 0; i < 180; i++) {
        sim.step();
        const handle = getLinkPortPos(load, 'rope');
        expect(Math.hypot(handle.x - 500, handle.y - 160)).toBeLessThan(r + 0.1);
      }
    });
    simulate([anchor, start, part('scissors', 440, 260), part('rubber_ball', 410, 180)], [cord], sim => {
      advance(sim, 30);
      const load = sim.getStates()[1];
      const x = load.x;
      expect(sim.getRopes().get(cord.id)?.tail).toBeDefined();
      advance(sim, 45);
      expect(load.x).toBeGreaterThan(x + 40);
      expect(load.y).toBeGreaterThan(160 + r + 30);
    });
  });

  it('waits for the falling steel ball, cuts once and leaves both knots attached', () => {
    const { parts, links } = SANDBOX_EXAMPLES[2];
    simulate(parts, links, sim => {
      advance(sim, 30);
      expect(sim.getRopes().get('line')?.tail).toBeUndefined();
      advance(sim, 110);
      const rope = sim.getRopes().get('line')!;
      const load = sim.getStates().find(p => p.id === 'pail')!;
      expect(rope.points[0]).toEqual({ x: 700, y: 180 });
      expect(rope.tail?.[0]).toEqual(getLinkPortPos(load, 'rope'));
      expect(sim.drainSounds().filter(s => s.type === 'snip')).toHaveLength(1);
      expect(rope.tail!.every(p => Number.isFinite(p.x + p.y))).toBe(true);
    });
  });

  it('stays open indefinitely without a push, even with a rope between the blades', () => {
    simulate([anchor, bucket, part('scissors', 480, 260)], [cord], sim => {
      advance(sim, 600);
      expect(sim.getStates()[2].animProgress).toBe(0);
      expect(sim.getRopes().get(cord.id)?.tail).toBeUndefined();
      expect(sim.drainSounds().some(s => s.type === 'snip')).toBe(false);
    });
  });

  it('responds to a balloon on rotated handles but leaves a neighboring rope intact', () => {
    const blades = { ...part('scissors', 360, 260), angle: Math.PI };
    simulate([anchor, bucket, blades, part('balloon', 390, 400)], [cord], sim => {
      advance(sim, 180);
      expect(sim.getStates()[2].triggered).toBe(true);
      expect(sim.getRopes().get(cord.id)?.tail).toBeUndefined();
    });
  });

  it('ignores a ball passing the blade tips and a domino on the handles', () => {
    simulate([part('scissors', 500, 300), part('steel_ball', 540, 100), part('domino', 470, 200)], [], sim => {
      advance(sim, 120);
      expect(sim.getStates()[0].triggered).toBe(false);
    });
  });

  it('severs a pulley line before the bucket loads and prevents the door from opening', () => {
    const level = CAMPAIGN_LEVELS.find(l => l.slug === 'counterweight')!;
    const get = (type: PartType) => level.parts.find(p => p.type === type)!;
    const { points } = ropePath(get('bucket'), get('trapdoor'), get('pulley'));
    const spot = points[9];
    const parts = [...level.parts, ...level.solutionParts!, part('scissors', spot.x - 13, spot.y),
      part('rubber_ball', spot.x - 44, spot.y - 80, 'striker')];
    simulate(parts, level.solutionLinks!, sim => {
      advance(sim, 300);
      expect(sim.getRopes().get(level.solutionLinks![0].id)?.tail).toBeDefined();
      const dropped = sim.getStates().find(p => p.type === 'bucket')!;
      expect(dropped.y).toBeGreaterThan(get('bucket').y + 60);
      expect(sim.getRopes().get(level.solutionLinks![0].id)?.points[0]).toEqual(getLinkPortPos(dropped, 'rope'));
      expect(sim.getStates().find(p => p.type === 'trapdoor')?.triggered).toBe(false);
      expect(sim.isWon()).toBe(false);
    });
  });
});

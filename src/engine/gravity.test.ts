import { beforeAll, describe, expect, it } from 'vitest';
import { GRAVITY_LEVELS } from '../levels/gravityLevels';
import { SANDBOX_EXAMPLES } from '../levels/sandboxExamples';
import { BOARD_HEIGHT, FRAME_THICKNESS, PartInstance, PartLink, PartType } from '../types/game';
import { getLinkPortPos } from './geometry';
import { compatibleLinks, getValidLinkInfo, routeIds, tieRope, touches } from './linkTargets';
import { initRapier, PhysicsSimulation } from './simulation';

beforeAll(initRapier);

function part(type: PartType, x: number, y: number, id: string = type): PartInstance {
  return { type, x, y, id, flipped: false, locked: false, angle: 0 };
}

function run(parts: PartInstance[], links: PartLink[], check: (sim: PhysicsSimulation) => void) {
  const sim = new PhysicsSimulation(parts, links);
  try {
    check(sim);
  } finally {
    sim.destroy();
  }
}

function advance(sim: PhysicsSimulation, frames: number) {
  for (let i = 0; i < frames; i++) sim.step();
}

describe('Chutes', () => {
  it('carries a higher drop faster across the lip and farther up an opposing chute', () => {
    function roll(startY: number) {
      const parts = [part('steel_ball', 460, startY), part('chute', 500, 400),
        { ...part('chute', 660, 400, 'return'), flipped: true }];
      let speed = 0, peakY = Infinity;
      run(parts, [], sim => {
        const [ball] = sim.getStates();
        for (let frame = 0; frame < 150; frame++) {
          const x = ball.x;
          sim.step();
          if (x < 580 && ball.x >= 580) speed = (ball.x - x) * 60;
          if (ball.x > 660) peakY = Math.min(peakY, ball.y);
        }
      });
      return { speed, peakY };
    }

    const low = roll(260), high = roll(100);
    expect(low.speed).toBeGreaterThan(0);
    expect(low.peakY).toBeLessThan(400);
    expect(high.speed).toBeGreaterThan(low.speed * 1.2);
    expect(high.peakY).toBeLessThan(low.peakY - 30);
  });
});

describe('Freestanding parts', () => {
  for (const [type, base] of [['fishbowl', 32], ['rocket', 44], ['candle', 30], ['flashlight', 22]] as const) {
    it(`lets a ${type} fall onto a shelf or the frame even when locked for editing`, () => {
      const parts = [part(type, 300, 160), { ...part(type, 700, 160, 'locked'), locked: true },
        part('plank', 300, 409)];
      run(parts, [], sim => {
        advance(sim, 180);
        const [supported, free] = sim.getStates();
        expect(supported.y).toBeCloseTo(400 - base, 0);
        expect(free.y).toBeCloseTo(BOARD_HEIGHT - FRAME_THICKNESS - base, 0);
        expect(free.triggered).toBe(false);
        expect(sim.drainSounds().some(s => s.type === 'launch')).toBe(false);
      });
    });
  }

  it('carries a cold rocket sideways on a belt and drops it off the end', () => {
    const rocket = { ...part('rocket', 300, 360), angle: Math.PI / 2 };
    const belt = { ...part('conveyor', 500, 400), props: { width: 640, selfPowered: true } };
    run([rocket, belt], [], sim => {
      const [ship] = sim.getStates();
      advance(sim, 60);
      expect(ship.x).toBeGreaterThan(450);
      expect(ship.y).toBeCloseTo(365, 0);
      advance(sim, 120);
      expect(ship.x).toBeGreaterThan(820);
      expect(ship.y).toBeGreaterThan(450);
      expect(ship.triggered).toBe(false);
    });
  });

  it('rings a bell on contact but ignores a candle or unlit rocket falling beside it', () => {
    for (const type of ['candle', 'rocket'] as const) {
      for (const x of [300, 350]) {
        run([part(type, x, 160), part('bell', 300, 400)], [], sim => {
          advance(sim, 100);
          expect(sim.isWon()).toBe(x === 300);
        });
      }
    }
  });

  it('keeps a bell marked for a bucket pull silent on impact', () => {
    const bell = { ...part('bell', 300, 400), props: { requiresPull: true } };
    run([part('steel_ball', 300, 160), bell], [], sim => {
      advance(sim, 100);
      expect(sim.isWon()).toBe(false);
    });
  });
});

describe('Tying a rope', () => {
  for (const type of ['steel_ball', 'rubber_ball'] as const) {
    it(`keeps ${type} free at either end of a rope, including in older saves`, () => {
      const ball = part(type, 400, 440);
      const balloon = part('balloon', 400, 200);
      const sources = [balloon, part('pulley', 300, 100), part('eye_hook', 400, 100),
        part('bucket', 800, 360), part('seesaw', 600, 500)];
      const parts = [ball, ...sources];
      expect(getValidLinkInfo(ball, parts)).toBeNull();
      for (const source of sources.filter(p => p.type !== 'pulley')) {
        expect(getValidLinkInfo(source, parts)?.targets.has(ball.id)).toBe(false);
      }

      const valid: PartLink = { id: 'lift', type: 'rope', fromId: balloon.id, toId: 'seesaw', viaId: 'pulley' };
      const invalid: PartLink[] = [
        { id: 'hang', type: 'rope', fromId: balloon.id, toId: ball.id },
        { id: 'reverse', type: 'rope', fromId: ball.id, toId: balloon.id, viaIds: ['pulley'] },
        { id: 'guide', type: 'rope', fromId: 'bucket', toId: 'seesaw', viaId: ball.id },
      ];
      for (const link of invalid) expect(tieRope(parts, [valid], [], link)).toEqual([valid]);
      expect(compatibleLinks(parts, [...invalid, valid])).toEqual([valid]);
      run([ball, balloon], [invalid[0]], sim => {
        expect(sim.getRopes().size).toBe(0);
        expect(sim.getStates()[1].tethered).toBe(false);
        advance(sim, 120);
        expect(sim.getStates()[0].y).toBeGreaterThan(600);
      });
    });
  }

  it('keeps a balloon pop signal when removing old ball ropes and scissor wires', () => {
    const parts = [part('balloon', 400, 200), part('rubber_ball', 400, 500),
      part('scissors', 380, 320), part('trapdoor', 900, 200)];
    const wire: PartLink = { id: 'pop', type: 'wire', fromId: 'balloon', toId: 'trapdoor' };
    expect(compatibleLinks(parts, [
      { id: 'old', type: 'rope', fromId: 'balloon', toId: 'rubber_ball' },
      wire, { ...wire, id: 'cut', toId: 'scissors' },
    ])).toEqual([wire]);
  });

  it('uses pulleys only as guides and preserves older hanging loads on import', () => {
    const parts = [part('bucket', 300, 480), part('bulb', 600, 300),
      part('pulley', 450, 260, 'near'), part('pulley', 320, 100, 'chosen')];
    const pull: PartLink = { id: 'pull', type: 'rope', fromId: 'bucket', toId: 'bulb' };
    const hanging: PartLink = { id: 'hang', type: 'rope', fromId: 'chosen', toId: 'bucket' };
    expect(getValidLinkInfo(parts[3], parts)).toBeNull();
    expect(tieRope(parts, [], [], hanging)).toEqual([]);
    expect(tieRope(parts, [], [], { ...hanging, fromId: 'bucket', toId: 'chosen' })).toEqual([]);
    expect(compatibleLinks(parts, [hanging])).toEqual([hanging]);
    expect(tieRope(parts, [], [], pull)).toEqual([{ ...pull, viaIds: [] }]);
    expect(tieRope(parts, [hanging], [], pull)).toEqual([{ ...pull, viaIds: [] }]);
    expect(tieRope(parts, [hanging], [], { ...pull, viaIds: ['near'] })).toEqual([{ ...pull, viaIds: ['near'] }]);
  });

  it('reserves the factory knot on one end of the beam and allows replacing just the other end', () => {
    const finale = GRAVITY_LEVELS[4];
    const parts = [...finale.parts, ...finale.solutionParts!, part('pulley', 140, 140, 'near')];
    const beam = parts.find(p => p.type === 'seesaw')!;
    const rope = { ...finale.solutionLinks![0], viaIds: ['near', 'far'] };
    const fixed = finale.links;
    expect(getValidLinkInfo(beam, parts, fixed, 1)).toBeNull();
    expect(getValidLinkInfo(beam, parts, fixed, -1)?.targets.has('pail')).toBe(true);
    expect(tieRope(parts, fixed, fixed, { ...rope, toSide: 1 })).toEqual(fixed);
    const tied = tieRope(parts, fixed, fixed, rope);
    expect(tied).toEqual([...fixed, rope]);
    expect(touches(tied.at(-1)!, 'far')).toBe(true);
    const changed = tieRope(parts, tied, fixed, { ...rope, viaIds: ['far'] });
    expect(changed.slice(0, -1)).toEqual(fixed);
    expect(routeIds(changed.at(-1)!)).toEqual(['far']);
    expect(tieRope(parts, changed, fixed, { ...rope, viaIds: [] })).toEqual(fixed);
  });

  it('supports independent pop wires, either rope direction and legacy saves', () => {
    const balloon = part('balloon', 400, 200);
    const beam = part('seesaw', 480, 400);
    const parts = [balloon, beam, part('trapdoor', 900, 200), part('pulley', 480, 100)];
    const wire: PartLink = { id: 'w', type: 'wire', fromId: 'balloon', toId: 'trapdoor' };
    const rope: PartLink = { id: 'r', type: 'rope', fromId: 'balloon', toId: 'seesaw', toSide: -1, viaId: 'pulley' };
    expect(getValidLinkInfo(balloon, parts, [rope])?.targets.has('trapdoor')).toBe(true);
    const tied = tieRope(parts, [wire], [], rope);
    expect(routeIds(JSON.parse(JSON.stringify(tied[1])))).toEqual(['pulley']);
    expect(tieRope(parts, tied, [], {
      id: 'remove', type: 'rope', fromId: 'seesaw', fromSide: -1, toId: 'balloon',
    })).toEqual([wire]);
  });
});

describe('Ropes & Gravity', () => {
  for (const type of ['bulb', 'bell', 'trapdoor'] as const) {
    it(`tethers a loaded bucket directly to a ${type} without pulling it`, () => {
      const target = part(type, 500, 220);
      const { x } = getLinkPortPos(target, 'rope');
      const parts = [part('bucket', x, 480), target, part('steel_ball', x, 360), part('pulley', 280, 100)];
      const direct: PartLink = { id: 'line', type: 'rope', fromId: 'bucket', toId: type };
      run(parts, [direct], sim => {
        advance(sim, 120);
        const [pail, device] = sim.getStates();
        expect(pail).toMatchObject({ triggered: true, animProgress: 0 });
        expect(pail.y).toBeCloseTo(480, 0);
        expect(device).toMatchObject({ triggered: false, powered: false, goalTriggered: false });
        expect(sim.getRopes().get('line')?.points.at(-1)).toEqual(getLinkPortPos(device, 'rope'));
      });
    });
  }

  it('pulls at the chosen beam end, with the knot following the rotating beam', () => {
    for (const side of [-1, 1] as const) {
      const beam = part('seesaw', 600, 400);
      const balloon = part('balloon', 600 + side * 88, 220);
      run([beam, balloon], [{ id: 'r', type: 'rope', fromId: beam.id, fromSide: side, toId: balloon.id }], sim => {
        advance(sim, 100);
        const [lever, lift] = sim.getStates();
        expect(lever.beamAngle! * side).toBeLessThan(-0.15);
        const points = sim.getRopes().get('r')!.points;
        expect(points[0]).toEqual(getLinkPortPos(lever, 'rope', side));
        expect(points.at(-1)).toEqual(getLinkPortPos(lift, 'rope'));
      });
    }
  });

  it('tips a seesaw under a rolling ball and leaves the rope on the beam after a puncture', () => {
    const { parts, links } = SANDBOX_EXAMPLES.find(e => e.name === 'Air lift')!;
    run(parts, links, sim => {
      advance(sim, 100);
      const [, beam, load] = sim.getStates();
      expect(beam.beamAngle).toBeGreaterThan(0.15);
      expect(load.x).toBeGreaterThan(beam.x + 80);
    });
    run([parts[0], parts[1], part('pin', 640, 190)], links, sim => {
      advance(sim, 100);
      const [balloon, beam] = sim.getStates();
      expect(balloon.popped).toBe(true);
      const rope = sim.getRopes().get('liftCord')!;
      expect(rope.looseEnd).toBe(true);
      expect(rope.points[0]).toEqual(getLinkPortPos(beam, 'rope', -1));
    });
  });

  it('pops a balloon at rotated blade tips without closing the handles', () => {
    run([{ ...part('scissors', 500, 300), angle: Math.PI / 2 }, part('balloon', 520, 460)], [], sim => {
      advance(sim, 120);
      const [shears, balloon] = sim.getStates();
      expect(shears.triggered).toBe(false);
      expect(balloon.popped).toBe(true);
      expect(sim.drainSounds().filter(s => s.type === 'balloon_pop')).toHaveLength(1);
    });
  });

  it('allows a balloon to rest against an idle gear until it turns', () => {
    const parts = [part('gear', 600, 240), part('balloon', 600, 380), part('motor', 300, 240)];
    for (const running of [false, true]) {
      run(parts, running ? [{ id: 'belt', type: 'belt', fromId: 'motor', toId: 'gear' }] : [], sim => {
        advance(sim, 180);
        expect(sim.getStates()[1].popped).toBe(running);
      });
    }
  });

  it('keeps the hoist seated through a full run and needs both guides in the reference layout', () => {
    const lift = GRAVITY_LEVELS[2];
    const parts = [...lift.parts, ...lift.solutionParts!];
    const rope = lift.solutionLinks![0];
    for (const viaIds of [[], ['near'], ['far'], ['far', 'near'], ['near', 'far']]) {
      const correct = viaIds[0] === 'near' && viaIds[1] === 'far';
      const links = tieRope(parts, [], [], { ...rope, viaIds });
      run(parts, links, sim => {
        const length = () => {
          const points = sim.getRopes().get('hoist')!.points;
          return points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);
        };
        const rest = length();
        let error = 0;
        for (let i = 0; i < 720; i++) {
          sim.step();
          if (correct) error = Math.max(error, Math.abs(length() - rest));
        }
        expect(sim.isWon()).toBe(correct);
        if (correct) {
          expect(error / rest).toBeLessThan(0.02);
          for (const p of sim.getStates().filter(p => p.type === 'bucket')) expect(p.triggered).toBe(true);
          for (const p of sim.getStates().filter(p => p.type === 'pulley')) expect(Math.abs(p.spinAngle!)).toBeGreaterThan(5);
        }
      });
    }
    run(parts.filter(p => p.type !== 'steel_ball'), [rope], sim => {
      advance(sim, 720);
      expect(sim.isWon()).toBe(false);
    });
  });

  it('cuts the span between guides and releases both travel stops', () => {
    const lift = GRAVITY_LEVELS[2];
    const parts = [
      ...lift.parts, ...lift.solutionParts!,
      { ...part('scissors', 460, 80), angle: -Math.PI / 2 },
      part('balloon', 440, 240),
    ];
    run(parts, lift.solutionLinks!, sim => {
      advance(sim, 300);
      expect(sim.getRopes().get('hoist')?.tail).toBeDefined();
      expect(sim.getStates().find(p => p.id === 'red')!.y).toBeGreaterThan(630);
      expect(sim.getStates().find(p => p.id === 'pail')!.y).toBeGreaterThan(650);
    });
  });
});

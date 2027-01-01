import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { clampToBoard, findOverlapPoint, hasAdjustableLength, maxPartLength, minPartLength, snapAngle, snapToGrid } from '../engine/geometry';
import { compatibleLinks, getValidLinkInfo, routeIds, tieRope, toggleLink } from '../engine/linkTargets';
import { PART_CATALOG } from '../engine/partCatalog';
import { initRapier, PhysicsSimulation } from '../engine/simulation';
import { LevelDefinition, PartInstance, PLACEMENT_STEP } from '../types/game';
import { CHALLENGE_LEVELS } from './challengeLevels';
import { ALL_LEVELS, CAMPAIGN_LEVELS, levelNumber, nextInSet } from './campaignLevels';
import { MACHINE_LEVELS } from './machineLevels';
import { MASTER_LEVELS } from './masterLevels';

beforeAll(initRapier);

// Yield between synchronous simulations so Vitest can receive progress acknowledgements on slower runners.
afterEach(() => new Promise<void>(resolve => setTimeout(resolve, 0)));

const bySlug = (slug: string) => ALL_LEVELS.find(level => level.slug === slug)!;

function wins(level: LevelDefinition, parts = level.solutionParts ?? [], links = level.solutionLinks ?? [],
  seconds = 12, detectFailure = false) {
  const sim = new PhysicsSimulation([...level.parts, ...parts], [...level.links, ...links],
    level.objectives, { detectFailure });
  try {
    for (let frame = 0; frame < 60 * seconds && !sim.isWon(); frame++) {
      sim.step();
      const failure = sim.getRunFailure();
      if (failure) throw new Error(`${level.slug}: ${failure.message} at ${failure.at.toFixed(2)}s`);
    }
    return sim.isWon();
  } finally {
    sim.destroy();
  }
}

// The tray drops a horizontal part first. A valid final pose alone isn't enough.
function canPlace(level: LevelDefinition, parts: PartInstance[]) {
  const placed = [...level.parts];
  const bonus = level.act === 'bonus';
  for (const p of parts) {
    const { x, y } = clampToBoard(p, bonus);
    if (p.x !== x || p.y !== y || x !== snapToGrid(x) || y !== snapToGrid(y)) return false;
    if (findOverlapPoint({ ...p, angle: 0 }, placed) || findOverlapPoint(p, placed)) return false;
    placed.push(p);
  }
  return true;
}

describe('All puzzles', () => {
  it('keeps existing save keys as the campaign grows', () => {
    expect(CAMPAIGN_LEVELS.map(l => l.id)).toEqual([
      1, 2, 3, 4, 5, 6, 8, 9, 12, 10, 14, 11, 7, 13, 15,
      21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45,
      46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60,
    ]);
    CAMPAIGN_LEVELS.forEach((level, i) => expect(level.act).toBe(1 + Math.floor(i / 5)));
    expect(CHALLENGE_LEVELS.map(l => l.id)).toEqual([16, 17, 18, 19, 20]);
    expect(CHALLENGE_LEVELS.every(l => l.act === 'bonus')).toBe(true);
    expect(ALL_LEVELS).toEqual([...CAMPAIGN_LEVELS, ...CHALLENGE_LEVELS]);
  });

  it('advances in display order and returns to the picker after each set', () => {
    for (const [index, level] of ALL_LEVELS.entries()) {
      expect(levelNumber(level.id)).toBe(index + 1);
      const last = [55, 60].includes(index + 1);
      expect(nextInSet(level)).toBe(last ? undefined : ALL_LEVELS[index + 1]);
    }
  });

  it('gives each puzzle a unique, human-readable source name', () => {
    expect(new Set(ALL_LEVELS.map(level => level.slug)).size).toBe(ALL_LEVELS.length);
    for (const level of ALL_LEVELS) {
      expect(level.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      for (const part of [...level.parts, ...(level.solutionParts ?? [])]) {
        expect(part.id).not.toMatch(/^[ls]\d+_/);
      }
    }
  });

  it('uses the catalog names in goals, hints and objective labels', () => {
    const retiredNames = /\b(?:pails?|lens(?:es)?|gates?|mats?|fists?|terracotta)\b/i;
    for (const { slug, goalDescription, hints, objectives } of ALL_LEVELS) {
      for (const text of [goalDescription, ...hints, ...(objectives ?? []).map(goal => goal.label)]) {
        expect(text, slug).not.toMatch(retiredNames);
      }
    }
  });

  for (const level of ALL_LEVELS) {
    describe(level.slug, () => {
      const solution = level.solutionParts!;
      it('can be built from the tray on the normal grid', () => {
        expect(new Set(level.inventory.map(i => i.type)).size).toBe(level.inventory.length);
        const trayTotal = level.inventory.reduce((sum, i) => sum + i.count, 0);
        if (level.act === 'bonus') {
          expect(solution.length).toBeGreaterThanOrEqual(6);
          expect(trayTotal).toBeGreaterThanOrEqual(solution.length + 2);
        } else if (level.act >= 3) {
          expect(trayTotal).toBeGreaterThan(solution.length);
        }
        const tray = level.inventory.map(item => ({ ...item }));
        for (const part of solution) {
          const item = tray.find(i => i.type === part.type && i.count > 0);
          expect(item, part.id).toBeDefined();
          if ((part.type === 'fuse' || (level.act === 'bonus' && hasAdjustableLength(part.type))) && part.props?.width) {
            // Fuses (and planks/conveyors in bonus challenges) can be resized after dropping the tray piece.
            const width = part.props.width;
            const dropped = { ...part, angle: 0, props: item!.props };
            const placed = [...level.parts, ...solution.slice(0, solution.indexOf(part))];
            expect(part.props).toEqual({ ...item!.props, width });
            expect(findOverlapPoint(dropped, placed)).toBeNull();
            expect(width).toBeGreaterThanOrEqual(minPartLength(part.type));
            expect(width).toBeLessThanOrEqual(maxPartLength(dropped, placed));
            expect(width % PLACEMENT_STEP).toBe(0);
          } else expect(part.props).toEqual(item!.props);
          item!.count--;
          const spec = PART_CATALOG[part.type];
          expect(part.angle).toBeCloseTo(spec.rotatable ? snapAngle(part.angle, spec.snapDegrees) : 0);
          if (part.flipped) expect(spec.flippable).toBe(true);
        }
        expect(canPlace(level, solution)).toBe(true);
        const parts = level.parts.concat(solution);
        const links = level.links.concat(level.solutionLinks ?? []);
        expect(compatibleLinks(parts, links)).toEqual(links);
        for (const link of level.solutionLinks ?? []) {
          const info = getValidLinkInfo(parts.find(p => p.id === link.fromId)!, parts, level.links, link.fromSide, link.type);
          expect(info?.type, link.id).toBe(link.type);
          expect(info?.targets.has(link.toId), link.id).toBe(true);
        }
      });

      it('stays unsolved for 30 seconds untouched and wins within 12 seconds when built', () => {
        expect(wins(level, [], [], 30)).toBe(false);
        expect(wins(level, solution, level.solutionLinks, Math.min(12, level.autoResetAfter), true)).toBe(true);
      });

      if (level.solutionLinks?.length) {
        it('works from the opposite end and lets either end disconnect just that link', () => {
          const parts = level.parts.concat(solution);
          let links = level.links;
          for (const link of level.solutionLinks!) {
            const reverse = {
              ...link, fromId: link.toId, toId: link.fromId, fromSide: link.toSide, toSide: link.fromSide,
              viaId: undefined, viaIds: routeIds(link).reverse(),
            };
            const start = parts.find(p => p.id === reverse.fromId)!;
            const info = getValidLinkInfo(start, parts, level.links, reverse.fromSide, reverse.type);
            expect(info?.targets.has(reverse.toId), link.id).toBe(true);
            const next = toggleLink(parts, links, level.links, reverse);
            expect(next).toHaveLength(links.length + 1);
            for (const end of [link, reverse]) {
              const remove = { ...end, id: 'disconnect', viaId: undefined, viaIds: [] };
              expect(toggleLink(parts, next, level.links, remove)).toEqual(links);
            }
            links = next;
          }
          expect(wins(level, solution, links.slice(level.links.length))).toBe(true);
        });
      }

      for (const link of level.solutionLinks ?? []) {
        it(`needs the ${link.type} from ${link.fromId} in this build`, () => {
          expect(wins(level, solution, level.solutionLinks!.filter(l => l !== link))).toBe(false);
        });
        if (link.type === 'rope' && routeIds(link).length) {
          it('leaves the rope direct until the player chooses the route', () => {
            const parts = level.parts.concat(solution);
            const others = level.solutionLinks!.filter(l => l !== link);
            const draft = { ...link, viaId: undefined, viaIds: [] };
            const direct = tieRope(parts, others, level.links, draft);
            expect(routeIds(direct.at(-1)!)).toEqual([]);
            expect(wins(level, solution, direct)).toBe(false);
            const routed = tieRope(parts, direct, level.links, { ...draft, viaIds: routeIds(link) });
            expect(routeIds(routed.at(-1)!)).toEqual(routeIds(link));
            expect(wins(level, solution, routed)).toBe(true);
          });
        }
      }
    });
  }
});

describe('Campaign balance', () => {
  const exactAngles: Partial<Record<string, string[]>> = {
    // Both chutes have to catch a vertical drop and feed the next ramp.
    'curved-descent': ['curved-descent-solution-ch'],
    'catch-the-wind': ['catch-the-wind-solution-chute'],
    // These springs aim at a specific high switch, a loaded shelf or a high mouse landing.
    'the-grand-machine': ['the-grand-machine-solution-sp'],
    'return-flight': ['return-flight-solution-spring'],
    catapult: ['spring'],
    // These mats build height in place. The spring in Third Time Up clears the last wall.
    'third-time-up': ['mat', 'bounce'],
    'one-two-punch': ['mat'],
  };

  it('only awards a terracotta strike on the Seesaw Launch bell', () => {
    const level = bySlug('seesaw-launch');
    const steel = level.solutionParts![0];
    expect(wins(level, [{ ...steel, x: 820, y: 80 }])).toBe(false);
    expect(wins(level, [{ ...steel, x: 780, y: 160 }])).toBe(false);
  });

  for (const level of ALL_LEVELS) {
    it(`allows one-step adjustments around each placement in ${level.slug}`, () => {
      const solution = level.solutionParts!;
      const offsets = [-PLACEMENT_STEP, 0, PLACEMENT_STEP];
      for (const part of solution) {
        let successes = 0;
        for (const dx of offsets) {
          for (const dy of offsets) {
            const moved = solution.map(p => p === part ? { ...p, x: p.x + dx, y: p.y + dy } : p);
            if (canPlace(level, moved) && wins(level, moved)) successes++;
          }
        }
        // Gears must stay near their pitch circle. Magnet puzzles teach broad attraction.
        const minimum = part.type === 'gear' ? 3 : part.type === 'magnet' ? 8 : 6;
        expect(successes, part.id).toBeGreaterThanOrEqual(minimum);
      }
    });

    it(`allows an adjacent angle except for deliberate aim in ${level.slug}`, () => {
      const solution = level.solutionParts!;
      const precise = solution.filter(part => {
        const spec = PART_CATALOG[part.type];
        if (!spec.rotatable || part.type === 'mirror' || part.type === 'flashlight') return false;
        const step = spec.snapDegrees * Math.PI / 180;
        return ![-step, step].some(delta => {
          const rotated = solution.map(p => p === part ? { ...p, angle: p.angle + delta } : p);
          return canPlace(level, rotated) && wins(level, rotated);
        });
      });
      expect(precise.map(part => part.id)).toEqual(exactAngles[level.slug] ?? []);
    });
  }

  it('uses the domino row to activate the conveyor in Chain Reaction', () => {
    const level = bySlug('chain-reaction');
    expect(wins({ ...level, parts: level.parts.filter(p => p.type !== 'domino') })).toBe(false);
  });

  it('rejects a wire that bypasses the reversing motor in Chain Reaction', () => {
    const level = bySlug('chain-reaction');
    expect(wins(level, level.solutionParts,
      [{ id: 'bypass', type: 'wire', fromId: 'chain-reaction-switch', toId: 'chain-reaction-conv' }])).toBe(false);
  });

  it('rejects direct drops around the gate in Magnetic Sort', () => {
    const level = bySlug('magnetic-sort');
    const plank = level.solutionParts!.find(p => p.type === 'plank')!;
    const direct = [{ ...plank, x: 540, y: 340, angle: Math.PI / 6 }];
    expect(canPlace(level, direct)).toBe(true);
    expect(wins({ ...level, objectives: undefined }, direct, [])).toBe(true);
    expect(wins(level, direct, [])).toBe(false);
  });

  it('blocks the one-plank chute bypass in Curved Descent', () => {
    const level = bySlug('curved-descent');
    const plank = level.solutionParts!.find(p => p.type === 'plank')!;
    const bypass = [{ ...plank, x: 320, y: 340, angle: Math.PI / 6 }];
    expect(canPlace(level, bypass) && wins(level, bypass)).toBe(false);
  });

  it('reserves pre-belted driver hubs so gear trains cannot be bypassed with an extra belt', () => {
    for (const [slug, driverId] of [['missing-teeth', 'missing-teeth-driver'], ['the-works', 'the-works-mill']] as const) {
      const level = bySlug(slug);
      const parts = [...level.parts, ...level.solutionParts!];
      const driver = parts.find(p => p.id === driverId)!;
      expect(getValidLinkInfo(driver, parts, level.links, undefined, 'belt')).toBeNull();
    }
    const punch = bySlug('one-two-punch');
    const oneGear = punch.solutionParts!.filter(p => p.id !== 'upper');
    for (const toId of ['lower', 'out'] as const) {
      const bypass = { id: 'bypass', type: 'belt' as const, fromId: 'runner', toId };
      expect(wins(punch, oneGear, [bypass])).toBe(false);
    }
  });

  it('needs a real cut in Return Flight even if steel can knock terracotta directly into the bell', () => {
    const level = bySlug('return-flight');
    const steel = level.solutionParts!.find(p => p.type === 'steel_ball')!;
    const direct = [{ ...steel, x: 820, y: 160 }];
    expect(canPlace(level, direct)).toBe(true);
    expect(wins({ ...level, objectives: undefined }, direct)).toBe(true);
    expect(wins(level, direct)).toBe(false);
  });

  it('blocks the old single-reflection shortcut through the staggered walls', () => {
    const level = bySlug('light-bounce');
    const mirror = { ...level.solutionParts![0], y: 120, angle: -Math.PI / 6 };
    expect(canPlace(level, [mirror])).toBe(true);
    expect(wins(level, [mirror])).toBe(false);
  });

  it('leaves the finale bell for the player to rig and prevents a switch-to-bell shortcut', () => {
    const level = bySlug('the-grand-machine');
    const solution = level.solutionParts!;
    for (const part of solution) {
      expect(wins(level, solution.filter(p => p !== part)), part.id).toBe(false);
    }
    const spring = solution.filter(p => p.type === 'spring');
    expect(wins(level, spring)).toBe(false);
    const button = level.parts.find(p => p.type === 'switch')!;
    expect(getValidLinkInfo(button, level.parts, level.links)?.targets).toEqual(new Set(['the-grand-machine-laser']));
    const bucket = level.parts.find(p => p.type === 'bucket')!;
    expect(getValidLinkInfo(bucket, level.parts, level.links)?.targets.has('the-grand-machine-bell')).toBe(true);
    expect(wins(level, spring, [{ id: 'shortcut', type: 'wire', fromId: button.id, toId: 'the-grand-machine-bell' }])).toBe(false);
  });
});

describe('Reference builds', () => {
  for (const level of ALL_LEVELS) {
    it(`uses every reference part in ${level.title}`, () => {
      const solution = level.solutionParts!;
      for (const part of solution) {
        const links = (level.solutionLinks ?? []).filter(
          l => l.fromId !== part.id && l.toId !== part.id && !routeIds(l).includes(part.id),
        );
        expect(wins(level, solution.filter(p => p !== part), links), part.id).toBe(false);
      }
    });
  }
});

describe('Animal Antics, Clockwork Chaos, and Bonus Challenges', () => {
  for (const level of [...CAMPAIGN_LEVELS.filter(l => l.act === 10 || l.act === 11), ...CHALLENGE_LEVELS]) {
    it(`allows a different build order and player-generated IDs in ${level.title}`, () => {
      const solution = level.solutionParts!;
      const rename = (id: string) => solution.some(p => p.id === id) ? 'placed-' + id : id;
      const parts = solution.map(p => ({ ...p, id: rename(p.id) })).reverse();
      const links = level.solutionLinks?.map(k => ({
        ...k,
        fromId: rename(k.fromId),
        toId: rename(k.toId),
        viaId: k.viaId ? rename(k.viaId) : undefined,
        viaIds: k.viaIds?.map(rename),
      })).reverse();
      expect(canPlace(level, parts)).toBe(true);
      expect(wins(level, parts, links)).toBe(true);
    });
  }
});

describe('Optional challenges', () => {
  const [exchange, blackout, cargo, burglar, masterpiece] = CHALLENGE_LEVELS;
  const trayProps = (level: LevelDefinition, type: PartInstance['type']) =>
    level.inventory.find(i => i.type === type)?.props;

  it('requires resizing the tray lumber and fuse in Split-Second Exchange', () => {
    const unresized = exchange.solutionParts!.map(p =>
      hasAdjustableLength(p.type) ? { ...p, props: trayProps(exchange, p.type) } : p,
    );
    expect(wins(exchange, unresized, exchange.solutionLinks)).toBe(false);
  });

  it('needs the cold-start optical bootstrap and stretched ramp in Blackout Workshop', () => {
    const noBootstrap = blackout.solutionLinks!.filter(l => l.id !== 'p1');
    expect(wins(blackout, blackout.solutionParts, noBootstrap)).toBe(false);
    const shortRamp = blackout.solutionParts!.map(p =>
      p.type === 'plank' ? { ...p, props: trayProps(blackout, p.type) } : p,
    );
    expect(wins(blackout, shortRamp, blackout.solutionLinks)).toBe(false);
  });

  it('fails Fragile Cargo if a balloon hits the pins or the rocket fuse stays short', () => {
    const untethered = cargo.solutionLinks!.filter(l => l.id !== 't1');
    expect(wins(cargo, cargo.solutionParts, untethered)).toBe(false);
    const shortFuse = cargo.solutionParts!.map(p =>
      p.type === 'fuse' ? { ...p, props: trayProps(cargo, p.type) } : p,
    );
    expect(wins(cargo, shortFuse, cargo.solutionLinks)).toBe(false);
  });

  it('replaces the Last Domino shortcut with separate light, wind and rocket goals', () => {
    expect(cargo.inventory.some(item => item.type === 'domino')).toBe(false);
    const formerShortcut: PartInstance = {
      id: 'shortcut-domino', type: 'domino', x: 320, y: 80, angle: 0, flipped: false, locked: false,
    };
    expect(wins(cargo, [formerShortcut], [])).toBe(false);
  });

  it('needs the stretched upper bridge and lower fishbowl distraction in Cat Burglar', () => {
    const shortBridge = burglar.solutionParts!.map(p =>
      p.id === 'bridge' ? { ...p, props: trayProps(burglar, p.type) } : p,
    );
    expect(wins(burglar, shortBridge, burglar.solutionLinks)).toBe(false);
    const noBowl = burglar.solutionParts!.filter(p => p.type !== 'fishbowl');
    expect(wins(burglar, noBowl, burglar.solutionLinks)).toBe(false);
  });

  it('chains all five workshop stages in The Indirect Masterpiece', () => {
    const shortBridge = masterpiece.solutionParts!.map(p =>
      p.id === 'bridge' ? { ...p, props: trayProps(masterpiece, p.type) } : p,
    );
    expect(wins(masterpiece, shortBridge, masterpiece.solutionLinks)).toBe(false);
  });
});

describe('Workshop Machines', () => {
  const [wind, gears, , timing, finale] = MACHINE_LEVELS;

  it('needs the fan to blow toward the windmill', () => {
    const parts = wind.parts.map(p => p.type === 'fan' ? { ...p, flipped: true } : p);
    expect(wins({ ...wind, parts })).toBe(false);
  });

  it('allows the missing gears to be installed from either end', () => {
    const [left, right, beam] = gears.solutionParts!;
    const reversed = [right, left, beam];
    expect(canPlace(gears, reversed)).toBe(true);
    expect(wins(gears, reversed)).toBe(true);
  });

  it('allows several balloon placements but misses if the blades close too early', () => {
    const [timer, stop, blades] = timing.solutionParts!;
    for (const x of [660, 680]) {
      for (const y of [380, 400]) {
        const parts = [{ ...timer, x, y }, stop, blades];
        expect(canPlace(timing, parts)).toBe(true);
        expect(wins(timing, parts)).toBe(true);
      }
    }
    expect(wins(timing, [{ ...timer, y: 320 }, stop, blades])).toBe(false);
  });

  it('blocks the former balloon-only shortcuts in Perfect Timing', () => {
    const [timer] = timing.solutionParts!;
    const shortcuts = [[540, 380], [540, 400], [560, 380], [560, 400], [560, 420]];
    for (const [x, y] of shortcuts) {
      expect(wins(timing, [{ ...timer, x, y }], []), `(${x}, ${y})`).toBe(false);
    }
  });

  it('keeps the starter rope attached in the editor while allowing new sandbox links', () => {
    const hook = timing.parts.find(p => p.type === 'eye_hook')!;
    const bucket = timing.parts.find(p => p.type === 'bucket')!;
    expect(getValidLinkInfo(hook, timing.parts, timing.links)).toBeNull();
    expect(getValidLinkInfo(bucket, timing.parts, timing.links)).toBeNull();
    expect(getValidLinkInfo(hook, timing.parts)?.targets.has(bucket.id)).toBe(true);
  });

  it('keeps the reversed belt on the same roller as cutting the tether starts the windmill', () => {
    const sim = new PhysicsSimulation([...finale.parts, ...finale.solutionParts!], [...finale.links, ...finale.solutionLinks!]);
    try {
      const conveyor = sim.getStates().find(p => p.type === 'conveyor')!;
      expect(conveyor).toMatchObject({ flipped: true, powered: false });
      for (let i = 0; i < 300 && !sim.isWon(); i++) sim.step();
      expect(sim.getRopes().get('full-circle-rope')?.tail).toBeDefined();
      expect(sim.getStates().find(p => p.type === 'windmill')?.powered).toBe(true);
      expect(conveyor).toMatchObject({ flipped: true, powered: true });
      expect(sim.isWon()).toBe(true);
    } finally {
      sim.destroy();
    }
  });
});

describe('Master Inventor', () => {
  const [light, pop, breeze, flight, works] = MASTER_LEVELS;

  it('uses the reflected beam to power the magnet', () => {
    expect(wins(light, light.solutionParts, [])).toBe(false);
  });

  it('requires both marked baskets to be occupied', () => {
    for (const type of ['steel_ball', 'rubber_ball']) {
      const parts = light.parts.filter(p => p.type !== type);
      expect(wins({ ...light, parts })).toBe(false);
    }
  });

  it('requires the motor to send steel back toward the balloon', () => {
    const forward = pop.solutionParts!.map(p => ({ ...p, flipped: false }));
    expect(wins(pop, forward)).toBe(false);
  });

  it('uses both balls and allows several fan placements to drive the mill', () => {
    expect(wins({ ...breeze, parts: breeze.parts.filter(p => p.type !== 'steel_ball') })).toBe(false);
    const [gear, fan, ramp] = breeze.solutionParts!;
    let successes = 0;
    for (const dx of [-PLACEMENT_STEP, 0, PLACEMENT_STEP]) {
      for (const dy of [-PLACEMENT_STEP, 0, PLACEMENT_STEP]) {
        const parts = [gear, { ...fan, x: fan.x + dx, y: fan.y + dy }, ramp];
        if (canPlace(breeze, parts) && wins(breeze, parts)) successes++;
      }
    }
    expect(successes).toBeGreaterThanOrEqual(5);
  });

  it('needs the cut to happen during the swing', () => {
    const [ramp, timer, spring, blades] = flight.solutionParts!;
    expect(wins(flight, [ramp, { ...timer, x: 480 }, spring, blades])).toBe(false);
  });

  it('works when built backwards and needs each stage of the final drive', () => {
    const reversed = [...works.solutionParts!].reverse();
    expect(canPlace(works, reversed)).toBe(true);
    expect(wins(works, reversed)).toBe(true);
    for (const link of works.links.filter(l => l.type === 'belt')) {
      expect(wins({ ...works, links: works.links.filter(l => l !== link) }), link.id).toBe(false);
    }
  });
});

describe('Final campaign acts', () => {
  for (const level of CAMPAIGN_LEVELS.filter(l => l.act === 7 || l.act === 8 || l.act === 9)) {
    it(`uses the entire reference tray for ${level.title}`, () => {
      for (const part of level.solutionParts!) {
        const without = level.solutionParts!.filter(p => p !== part);
        const links = level.solutionLinks?.filter(
          l => l.fromId !== part.id && l.toId !== part.id && !routeIds(l).includes(part.id),
        );
        expect(wins(level, without, links), part.id).toBe(false);
      }
    });
  }

  it('needs the reversing drive and the side gear to deliver the cargo', () => {
    const finale = CAMPAIGN_LEVELS.find(l => l.slug === 'one-two-punch')!;
    const direct = { ...finale.solutionLinks![0], toId: 'out' };
    expect(wins(finale, finale.solutionParts, [direct])).toBe(false);
    const withoutSideGear = { ...finale, parts: finale.parts.filter(part => part.id !== 'side') };
    expect(wins(withoutSideGear)).toBe(false);
  });
});

describe('Power & Timing', () => {
  it('misses the balloon bell with a gust one length step too early or too late', () => {
    const finale = CAMPAIGN_LEVELS.find(l => l.slug === 'catch-the-draft')!;
    for (const width of [140, 180]) {
      const parts = finale.solutionParts!.map(p => p.type === 'fuse' ? { ...p, props: { width } } : p);
      expect(wins(finale, parts)).toBe(false);
    }
  });
});

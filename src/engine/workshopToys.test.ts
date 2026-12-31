import { beforeAll, describe, expect, it } from 'vitest';
import { part } from '../levels/builders';
import { PartInstance, PartLink, RuntimePartState } from '../types/game';
import { resolveDrives } from './drives';
import { computeLasers } from './laser';
import { getValidLinkInfo, tieRope } from './linkTargets';
import { initRapier, PhysicsSimulation } from './simulation';

beforeAll(initRapier);

function run(parts: PartInstance[], links: PartLink[], frames: number) {
  const sim = new PhysicsSimulation(parts, links);
  try {
    for (let i = 0; i < frames; i++) sim.step();
    const states = sim.getStates();
    return (id: string) => states.find(p => p.id === id)!;
  } finally {
    sim.destroy();
  }
}

describe('Animal Antics', () => {
  const ledge = part('ledge', 'plank', 540, 400, { width: 900 });
  const mouse = part('mouse', 'mouse', 460, 374);
  const cat = part('cat', 'cat', 260, 362);

  it('only starts a chase in sight on the same level', () => {
    const chase = run([ledge, cat, mouse], [], 60);
    expect(chase('mouse').x).toBeGreaterThan(630);
    expect(chase('cat').x).toBeGreaterThan(355);
    const screen = part('wall', 'plank', 360, 310, { width: 160 }, 90);
    const hidden = run([ledge, mouse, cat, screen], [], 60);
    expect(hidden('mouse').triggered).toBe(false);
    expect(hidden('cat').powered).toBe(false);
    expect(run([mouse, cat, { ...ledge, y: 460 }], [], 12)('mouse').triggered).toBe(false);
  });

  it('lets the fish distract the cat without stopping a fleeing mouse', () => {
    const bowl = part('bowl', 'fishbowl', 140, 358);
    const state = run([ledge, mouse, cat, bowl], [], 80);
    expect(state('cat')).toMatchObject({ triggered: true, flipped: true, powered: false });
    expect(state('cat').x).toBeLessThan(230);
    expect(state('mouse').x).toBeGreaterThan(700);
  });

  it('starts watching when a falling bowl reaches the cat’s shelf and stops if it falls past', () => {
    const bowl = part('bowl', 'fishbowl', 140, 160);
    const before = run([ledge, cat, bowl], [], 20);
    expect(before('cat').powered).toBe(false);
    const landed = run([ledge, cat, bowl], [], 120);
    expect(landed('bowl').y).toBeCloseTo(359, 0);
    expect(landed('cat').triggered).toBe(true);
    const short = part('ledge', 'plank', 320, 400, { width: 240 });
    const missed = run([short, cat, { ...bowl, y: 358 }], [], 120);
    expect(missed('bowl').y).toBeGreaterThan(600);
    expect(missed('cat').triggered).toBe(false);
  });

  it('shelters a single mouse per hole and latches its output for the next machine', () => {
    const home = part('home', 'mouse_hole', 740, 358);
    const gate = part('gate', 'trapdoor', 900, 520);
    const parts = [ledge, home, cat, mouse, { ...mouse, id: 'second', x: 570 }, gate];
    const state = run(parts, [{ id: 'open', type: 'wire', fromId: 'home', toId: 'gate' }], 200);
    expect(state('home').triggered).toBe(true);
    expect(state('gate').animProgress).toBe(1);
    expect(['mouse', 'second'].filter(id => state(id).sheltered)).toHaveLength(1);
  });
});

describe('Clockwork Chaos', () => {
  const bulb = part('bulb', 'bulb', 500, 300);
  const panel = part('panel', 'solar_panel', 920, 300);
  const motor = part('motor', 'motor', 700, 500, { requiresPower: true });
  const lead: PartLink = { id: 'supply', type: 'power', fromId: 'panel', toId: 'motor' };

  it('only routes over a selected pulley and needs a load and room for the stroke', () => {
    const pail = part('pail', 'bucket', 216, 460);
    const parts = [pail, part('wheel', 'pulley', 240, 140), bulb, panel, motor];
    const rope: PartLink = { id: 'tie', type: 'rope', fromId: 'pail', toId: 'bulb' };
    const direct = tieRope(parts, [lead], [], rope);
    expect(direct[1].viaIds).toEqual([]);
    const lines = tieRope(parts, direct, [], { ...rope, viaIds: ['wheel'] });
    expect(lines).toHaveLength(2);
    expect(lines[1].viaIds).toEqual(['wheel']);
    expect(getValidLinkInfo(pail, parts)?.targets.has('bulb')).toBe(true);
    expect(getValidLinkInfo(parts[1], parts)?.targets.has('bulb')).toBe(false);
    expect(run(parts, lines, 120)('bulb').powered).toBe(false);
    const loaded = [...parts, part('weight', 'steel_ball', 216, 240)];
    expect(run(loaded, lines, 120)('motor').powered).toBe(true);
    expect(run([...loaded, part('stop', 'plank', 216, 498)], lines, 120)('motor').powered).toBe(false);
  });

  it('keeps ghost beams cold and removes power as soon as the real beam is blocked', () => {
    const lamp = { ...bulb, powered: false };
    const screen = part('screen', 'plank', 740, 180);
    const parts: RuntimePartState[] = [lamp, panel, motor, screen].map(p => ({ ...p }));
    expect(computeLasers(parts, true).segments[0]).toMatchObject({ preview: true, hitSensor: true });
    resolveDrives(parts, [lead], 0);
    expect(parts[1].powered).toBe(false);
    parts[0].powered = true;
    resolveDrives(parts, [lead], 0);
    expect(parts[2].powered).toBe(true);
    parts[3].y = 300;
    resolveDrives(parts, [lead], 0);
    expect(parts[2].powered).toBe(false);
  });

  it('resolves cascaded solar power independently of insertion order, with no self-sustaining laser', () => {
    const laser = part('laser', 'laser', 500, 160, { requiresPower: true });
    const upper = part('upper', 'solar_panel', 920, 160);
    const first: PartLink = { ...lead, id: 'first', toId: 'laser' };
    const next = { ...lead, fromId: 'upper' };
    const parts: RuntimePartState[] = [motor, upper, laser, panel, { ...bulb, powered: true }].map(p => ({ ...p }));
    resolveDrives(parts, [next, first], 1 / 60);
    expect(parts[0]).toMatchObject({ powered: true, supplied: true, spinAngle: .075 });
    resolveDrives(parts, [next, { ...first, fromId: 'upper' }], 1 / 60);
    expect(parts[0].powered).toBe(false);
    expect(parts[2].powered).toBe(false);
  });

  it('winds through a full revolution and only throws a load from the lid, in the drive direction', () => {
    const parts = [part('box', 'jack_box', 600, 540), part('ball', 'steel_ball', 600, 400),
      part('motor', 'motor', 300, 540), part('neighbor', 'rubber_ball', 700, 370)];
    const belt: PartLink = { id: 'belt', type: 'belt', fromId: 'motor', toId: 'box' };
    expect(run(parts, [], 115)('ball').y).toBeGreaterThan(465);
    expect(run(parts, [belt], 82)('box').triggered).toBe(false);
    const forward = run(parts, [belt], 114);
    expect(forward('box').triggered).toBe(true);
    expect(forward('ball').x).toBeGreaterThan(700);
    expect(forward('neighbor').y).toBeGreaterThan(460);
    const reverse = run(parts.map(p => p.type === 'motor' ? { ...p, flipped: true } : p), [belt], 114);
    expect(reverse('ball').x).toBeLessThan(500);
    expect(reverse('ball').y).toBeLessThan(250);
  });
});

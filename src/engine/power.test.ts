import { beforeAll, describe, expect, it } from 'vitest';
import { part } from '../levels/builders';
import { PartLink, RuntimePartState } from '../types/game';
import { resolveDrives } from './drives';
import { advanceFire, flame } from './fire';
import { getValidLinkInfo } from './linkTargets';
import { initRapier, PhysicsSimulation } from './simulation';

beforeAll(initRapier);

const link = (type: PartLink['type'], fromId: string, toId: string): PartLink =>
  ({ id: fromId + toId, type, fromId, toId });

it('keeps a trip switch latched and applies normal and inverted wires', () => {
  const parts = [
    part('switch', 'switch', 320, 570), part('ball', 'steel_ball', 320, 280),
    part('normal', 'laser', 800, 230), part('inverted', 'laser', 990, 330, { initiallyPowered: true }),
  ];
  const sim = new PhysicsSimulation(parts, [link('wire', 'switch', 'normal'), link('wire', 'switch', 'inverted')]);
  try {
    expect(sim.getStates().slice(2).map(state => state.powered)).toEqual([false, true]);
    for (let frame = 0; frame < 110; frame++) sim.step();
    const [trip, , normal, inverted] = sim.getStates();
    expect(trip.triggered).toBe(true);
    expect(normal.powered).toBe(true);
    expect(inverted.powered).toBe(false);
  } finally {
    sim.destroy();
  }
});

it('does not trip a switch when a ball rests beside the plunger', () => {
  const sim = new PhysicsSimulation([
    part('switch', 'switch', 320, 570),
    part('shelf', 'plank', 390, 566, { width: 80 }),
    part('ball', 'rubber_ball', 358, 534),
  ], []);
  try {
    for (let frame = 0; frame < 60; frame++) sim.step();
    expect(sim.getStates()[0].triggered).toBe(false);
  } finally {
    sim.destroy();
  }
});

describe('Generator circuits', () => {
  it('keeps the control and power inputs separate even with a preinstalled lead', () => {
    const gen = part('gen', 'generator', 300, 240);
    const sw = part('sw', 'switch', 200, 400);
    const fan = part('fan', 'fan', 420, 400, { requiresPower: true });
    const parts = [sw, gen, fan, part('bell', 'bell', 820, 400)];
    const power = link('power', 'gen', 'fan'), wire = link('wire', 'sw', 'fan');
    expect(getValidLinkInfo(gen, parts, [wire])?.targets).toEqual(new Set(['fan']));
    expect(getValidLinkInfo(gen, parts, [power])).toBeNull();
    expect(getValidLinkInfo(sw, parts, [power])?.targets.has('fan')).toBe(true);
  });

  it('stops a feedback loop when the external puff ends', () => {
    const puff = { ...part('puff', 'bellows', 240, 240), powered: false };
    const parts: RuntimePartState[] = [part('fan', 'fan', 120, 240), part('mill', 'windmill', 380, 240),
      part('gen', 'generator', 540, 240), puff];
    const links = [link('belt', 'mill', 'gen'), link('power', 'gen', 'fan')];
    for (const on of [false, true, false]) {
      puff.powered = on;
      resolveDrives(parts, links, 1 / 60);
      expect(parts.every(p => p.powered === on)).toBe(true);
    }
  });

  it('propagates multiple stages in one tick without spinning twice or bypassing the switch', () => {
    const motor = { ...part('drive', 'motor', 160, 340), powered: true };
    const sw = { ...part('sw', 'switch', 300, 500), triggered: false };
    const parts: RuntimePartState[] = [part('laser', 'laser', 900, 240), part('b', 'generator', 720, 340),
      part('middle', 'motor', 500, 340), part('a', 'generator', 320, 340), motor, sw];
    const links = [link('power', 'b', 'laser'), link('belt', 'middle', 'b'), link('power', 'a', 'middle'),
      link('belt', 'drive', 'a'), link('wire', 'sw', 'laser')];
    resolveDrives(parts, links, 0);
    expect(parts[0]).toMatchObject({ supplied: true, powered: false });
    sw.triggered = true;
    resolveDrives(parts, links, 1 / 60);
    expect(parts[0].powered).toBe(true);
    expect(parts[2].spinAngle).toBeCloseTo(4.5 / 60);
    motor.powered = false;
    resolveDrives(parts, links, 1 / 60);
    expect(parts[0].powered).toBe(false);
  });
});

describe('Flame and fuse', () => {
  it('keeps the heat above the wick when a candle tips over', () => {
    const wax = { ...part('wax', 'candle', 300, 240, undefined, 90), powered: true };
    expect(flame(wax)).toEqual({ x: 330, y: 230 });
    const fuse: RuntimePartState = part('delay', 'fuse', 400, 230);
    advanceFire([wax, fuse], 1 / 60);
    expect(fuse.powered).toBe(true);
  });

  it('chains two fuses in either order and fires each terminal once at its labeled time', () => {
    for (const reverse of [false, true]) {
      const first: RuntimePartState = { ...part('first', 'fuse', 260, 200, { width: 80 }), flipped: true };
      const last: RuntimePartState = part('last', 'fuse', 200, 300, { width: 160 }, 90);
      const parts = [{ ...part('wax', 'candle', 320, 240), powered: true }, first, last];
      if (reverse) parts.reverse();
      for (let frame = 1; frame <= 181; frame++) {
        const sparks = advanceFire(parts, 1 / 60);
        expect(!!first.triggered).toBe(frame >= 60);
        expect(!!last.triggered).toBe(frame >= 180);
        if (frame === 181) expect(sparks).toHaveLength(1);
      }
    }
  });

  it('blows a candle out before ignition and leaves a burning fuse alight', () => {
    const wax = { ...part('wax', 'candle', 300, 340), powered: true };
    const fan = { ...part('fan', 'fan', 100, 300), powered: true };
    const fuse: RuntimePartState = part('delay', 'fuse', 380, 300);
    const parts = [wax, fan, fuse];
    advanceFire(parts, 1 / 60);
    expect(wax.powered).toBe(false);
    expect(fuse.powered).toBeFalsy();
    fan.powered = false;
    wax.powered = true;
    advanceFire(parts, 1 / 60);
    fan.powered = true;
    advanceFire(parts, 1 / 60);
    expect(wax.powered).toBe(false);
    expect(fuse.powered).toBe(true);
  });

  it('leaves smoke at the original wick, moving with the gust, without restarting it each step', () => {
    const sim = new PhysicsSimulation([part('wax', 'candle', 300, 340),
      { ...part('fan', 'fan', 500, 300), flipped: true }], []);
    try {
      const [wax] = sim.getStates();
      expect(wax.burstAge).toBeUndefined();
      sim.step();
      expect(wax.wickSmoke).toEqual({ x: 300, y: 310, angle: Math.PI });
      expect(wax.burstAge).toBe(0);
      for (let i = 0; i < 12; i++) sim.step();
      expect(wax.burstAge).toBeCloseTo(0.2);
      expect(wax.wickSmoke?.y).toBe(310);
      expect(wax.y).toBeGreaterThan(340);
      expect(wax.powered).toBe(false);
      for (let i = 0; i < 50; i++) sim.step();
      expect(wax.burstAge).toBeUndefined();
      expect(wax.wickSmoke).toBeUndefined();
    } finally { sim.destroy(); }
  });

  it('lights a wired candle on a signal and restores the unlit machine on reset', () => {
    const parts = [part('fire', 'candle', 300, 240), part('delay', 'fuse', 380, 200),
      part('second', 'candle', 680, 240), part('last', 'fuse', 760, 200),
      part('shelf', 'plank', 490, 279, { width: 500 })];
    const links = [link('wire', 'delay', 'second'), link('wire', 'last', 'bell')];
    parts.push(part('bell', 'bell', 900, 400));
    for (let run = 0; run < 2; run++) {
      const sim = new PhysicsSimulation(parts, links);
      try {
        const first = sim.getStates()[1];
        expect(first.burstAge).toBeUndefined();
        for (let i = 0; i < 90; i++) sim.step();
        expect(first.burstAge).toBe(0);
        expect(sim.getStates()[2].powered).toBe(false);
        sim.step();
        expect(first.burstAge).toBeCloseTo(1 / 60);
        expect(sim.getStates()[2].powered).toBe(true);
        for (let i = 0; i < 90; i++) sim.step();
        expect(sim.isWon()).toBe(true);
      } finally { sim.destroy(); }
    }
  });

  it('pops a balloon touching a flame and sends the pop signal', () => {
    const sim = new PhysicsSimulation([part('wax', 'candle', 400, 340), part('balloon', 'balloon', 400, 280),
      part('bell', 'bell', 800, 200)], [link('wire', 'balloon', 'bell')]);
    try {
      for (let i = 0; i < 30; i++) sim.step();
      expect(sim.isWon()).toBe(true);
      const [, balloon, bell] = sim.getStates();
      expect(balloon.burstAge).toBeCloseTo(29 / 60);
      expect(bell.burstAge).toBeCloseTo(28 / 60);
    } finally { sim.destroy(); }
  });
});

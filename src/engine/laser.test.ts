import { describe, expect, it } from 'vitest';
import { PartLink, RuntimePartState } from '../types/game';
import { handlePosition } from './scissors';
import { computeLasers, FOCAL_LENGTH } from './laser';

function part(id: string, type: RuntimePartState['type'], x: number, y: number, angle = 0): RuntimePartState {
  return { id, type, x, y, angle, flipped: false, locked: false };
}

describe('Laser paths', () => {
  it.each(['flashlight', 'bulb', 'laser'] as const)('keeps the %s source and off-axis lens position through a reflection', type => {
    const { segments, heat } = computeLasers([
      { ...part('source', type, 120, 200), powered: true },
      part('turn', 'mirror', 400, 200, Math.PI / 4),
      part('glass', 'magnifier', 420, 360),
    ]);
    expect(segments.map(s => s.source)).toEqual([type, type, type]);
    expect(segments[1].lens).toBeUndefined();
    expect(segments[2].lens).toEqual({ x: 420, y: 360 });
    expect(heat[0].x).toBeCloseTo(400);
    expect(heat[0].y).toBeCloseTo(360 + FOCAL_LENGTH);
  });

  it('joins both turns exactly and starts a fresh path for a second emitter', () => {
    const { segments, litSensorIds } = computeLasers([
      part('source', 'laser', 120, 400),
      part('first', 'mirror', 300, 400, -Math.PI / 4),
      part('second', 'mirror', 300, 160, -Math.PI / 4),
      part('target', 'sensor', 700, 160),
      part('other', 'laser', 120, 500),
    ]);
    expect(segments.map((s) => s.startsBeam)).toEqual([true, false, false, true]);
    for (const i of [0, 1]) {
      const turn = segments[i];
      expect(turn.hitReflect).toBe(true);
      expect(segments[i + 1].x1).toBe(turn.x2);
      expect(segments[i + 1].y1).toBe(turn.y2);
    }
    expect(litSensorIds).toEqual(new Set(['target']));
  });

  it('ends a returning beam on the emitter without hitting the same mirror twice', () => {
    const { segments } = computeLasers([
      part('source', 'laser', 120, 400),
      part('mirror', 'mirror', 300, 400, Math.PI / 2),
    ]);
    expect(segments).toHaveLength(2);
    expect(segments[1].x1).toBe(segments[0].x2);
    expect(segments[1].x2).toBeCloseTo(152);
  });

  it('passes through parts without solid bodies and through the gap between scissor handles', () => {
    const source = part('source', 'laser', 120, 300);
    const target = part('target', 'sensor', 800, 300);
    const scissors = part('scissors', 'scissors', 500, 300);
    const scenery = [part('hook', 'eye_hook', 250, 300), part('pin', 'pin', 400, 300),
      part('guide', 'pulley', 700, 300), scissors];
    expect(computeLasers([source, target, ...scenery]).litSensorIds).toEqual(new Set(['target']));

    const handle = handlePosition(scissors, 1);
    const { segments } = computeLasers([{ ...source, y: handle.y }, target, ...scenery]);
    expect(segments[0].x2).toBeCloseTo(handle.x - 12);
  });

  it('blocks light at the fan collider while leaving the space around it clear', () => {
    const source = part('source', 'laser', 120, 300);
    const target = part('target', 'sensor', 800, 300);
    const fan = part('fan', 'fan', 500, 334);
    expect(computeLasers([source, target, fan]).litSensorIds).toEqual(new Set(['target']));
    const { segments } = computeLasers([source, target, { ...fan, y: 300 }]);
    expect(segments[0].x2).toBeCloseTo(476);
  });

  it('treats a pulley as solid only when a rope passes over it', () => {
    const source = part('source', 'laser', 120, 300);
    const target = part('target', 'sensor', 800, 300);
    const guide = part('guide', 'pulley', 540, 300);
    const parts = [source, target, guide, part('a', 'bucket', 220, 500), part('b', 'bucket', 880, 500)];
    const rope: PartLink = { id: 'rope', type: 'rope', fromId: 'a', toId: 'b', viaIds: ['guide'] };
    expect(computeLasers(parts).litSensorIds).toEqual(new Set(['target']));
    expect(computeLasers(parts, true, [rope]).segments[0].x2).toBeCloseTo(516);
    expect(computeLasers(parts, false, [rope]).litSensorIds.size).toBe(0);
  });
});

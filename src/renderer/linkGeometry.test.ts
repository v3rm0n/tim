import { describe, expect, it } from 'vitest';
import { getLinkPortPos } from '../engine/geometry';
import { BOARD_HEIGHT, FRAME_THICKNESS, Point, RuntimePartState } from '../types/game';
import { beltWrap, cableCurve, pickLink, shaft } from './linkGeometry';

function part(type: RuntimePartState['type'], x: number, y: number): RuntimePartState {
  return { type, id: type, x, y, angle: 0, flipped: false, locked: false };
}

describe('Selecting a connection', () => {
  it('prefers an exact stroke to a nearby one and keeps the larger touch margin as a fallback', () => {
    const rope = { id: 'r', type: 'rope', fromId: 'bucket', toId: 'bulb' } as const;
    const wire = { id: 'w', type: 'wire', fromId: 'pin', toId: 'switch' } as const;
    const paths = new Map([['r', { x: 120 }], ['w', { x: 145 }]]);
    let restored = false;
    const ctx = {
      lineWidth: 0, save() {}, resetTransform() {}, restore() { restored = true; },
      isPointInStroke(path: Point, x: number) { return Math.abs(x - path.x) <= this.lineWidth / 2; },
    };
    const hit = (x: number, padding: number) => pickLink(ctx as unknown as CanvasRenderingContext2D,
      paths as unknown as Map<string, Path2D>, [rope, wire], { x, y: 210 }, padding);
    expect(hit(121, 34)).toBe(rope);
    expect(restored).toBe(true);
    expect(hit(170, 0)).toBeUndefined();
    expect(hit(170, 34)).toBe(wire);
  });
});

describe('Drive belts', () => {
  it('uses the same axle landmarks at board and campaign tile scale', () => {
    const motor = part('motor', 29, 65);
    expect(shaft(motor).y).toBe(62);
    expect(shaft(motor, 0.76).y).toBeCloseTo(65 - 3 * 0.76);
    const conveyor = { ...part('conveyor', 63, 24), props: { width: 108 } };
    expect(shaft(conveyor, 0.62).x).toBeCloseTo(63 - 36 * 0.62);
    const vertical = { ...conveyor, angle: Math.PI / 2, flipped: true };
    expect(shaft(vertical).y).toBeCloseTo(60);
  });

  it('meets both rims tangentially in either direction and at unequal radii', () => {
    const a = shaft(part('motor', 50, 80));
    for (const [x, y] of [[15, 20], [50, 300], [202, 77], [180, 230]]) {
      const b = shaft(part('generator', x, y));
      const wrap = beltWrap(a, b)!;
      for (const angle of [wrap.top, wrap.bottom]) {
        const nx = Math.cos(angle), ny = Math.sin(angle);
        const dx = (b.x + b.radius * nx) - (a.x + a.radius * nx);
        const dy = (b.y + b.radius * ny) - (a.y + a.radius * ny);
        expect(dx * nx + dy * ny).toBeCloseTo(0, 8);
      }
      expect(wrap.length).toBeCloseTo(beltWrap(b, a)!.length);
    }
  });

  it('closes the loop once and skips nested hubs while dragging', () => {
    const a = { x: 100, y: 120, radius: 15 };
    expect(beltWrap(a, { ...a, x: 300 })!.length).toBeCloseTo(400 + 30 * Math.PI);
    expect(beltWrap(a, a)).toBeNull();
    expect(beltWrap(a, { ...a, x: 103, radius: 10 })).toBeNull();
  });
});

describe('Cable routing', () => {
  it('keeps the pop switch beside the balloon knot as the tether swings', () => {
    const balloon = { ...part('balloon', 300, 240), angle: Math.PI / 2 };
    expect(getLinkPortPos(balloon, 'wire')).toEqual({ x: 310, y: 264 });
    expect(getLinkPortPos({ ...balloon, tethered: true }, 'wire')).toEqual({ x: 276, y: 250 });
  });

  it('leaves both plug faces outwards even when the machines face away', () => {
    const source = part('generator', 440, 260);
    const target = part('laser', 620, 360);
    const start = getLinkPortPos(source, 'power'), end = getLinkPortPos(target, 'power');
    const { first, last } = cableCurve(start, end, source, target);
    function projection(p: Point, center: Point, handle: Point) {
      return (p.x - center.x) * (handle.x - p.x) + (p.y - center.y) * (handle.y - p.y);
    }
    expect(projection(start, source, first)).toBeGreaterThan(0);
    expect(projection(end, target, last)).toBeGreaterThan(0);
  });

  it('bows vertical leads away from the sockets and keeps slack off the frame', () => {
    const source = part('sensor', 460, 180), target = part('bell', 460, 400);
    const vertical = cableCurve({ x: 484, y: 180 }, { x: 484, y: 400 }, source, target);
    expect(vertical.first.x).toBeGreaterThan(484);
    expect(vertical.last.x).toBeGreaterThan(484);
    const nearEdge = { x: 120, y: BOARD_HEIGHT - FRAME_THICKNESS - 12 };
    const bottom = cableCurve(nearEdge, { ...nearEdge, x: 930 }, nearEdge);
    for (const control of [bottom.first, bottom.last]) {
      expect(control.y).toBeGreaterThan(nearEdge.y);
      expect(control.y).toBeLessThan(BOARD_HEIGHT - FRAME_THICKNESS);
    }
    const zero = cableCurve(nearEdge, nearEdge, nearEdge);
    expect(zero.first).toEqual(nearEdge);
    expect(zero.last).toEqual(nearEdge);
  });
});

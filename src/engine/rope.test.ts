import { beforeAll, describe, expect, it } from 'vitest';
import { CAMPAIGN_LEVELS } from '../levels/campaignLevels';
import { BOARD_WIDTH, Point, RuntimePartState } from '../types/game';
import { getLinkPortPos, trapdoorPose } from './geometry';
import { ropePath } from './rope';
import { initRapier, PhysicsSimulation } from './simulation';

beforeAll(initRapier);

const level = CAMPAIGN_LEVELS.find(l => l.slug === 'counterweight')!;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

describe('Counterweight', () => {
  for (const mirrored of [false, true]) {
    it(`keeps both knots attached and the rope length constant with the bucket on the ${mirrored ? 'left' : 'right'}`, () => {
      const parts = level.parts.filter(p => ['trapdoor', 'bucket', 'pulley'].includes(p.type));
      const bucketStart = parts.find(p => p.type === 'bucket')!;
      parts.push({ ...bucketStart, type: 'steel_ball', id: 'weight', y: bucketStart.y - 60 });
      const sim = new PhysicsSimulation(mirrored
        ? parts.reverse().map(p => ({ ...p, x: BOARD_WIDTH - p.x, flipped: true }))
        : parts, [...level.links, ...level.solutionLinks!]);
      try {
        const get = (type: string) => sim.getStates().find(p => p.type === type)!;
        const door = get('trapdoor'), bucket = get('bucket'), wheel = get('pulley');
        const rest = ropePath(bucket, door, wheel);
        const initial = rest.points[rest.points.length - 1];
        const pivot = trapdoorPose(door).hinge;
        const bearing = (p: Point) => Math.atan2(p.y - pivot.y, p.x - pivot.x);
        let movingFrames = 0;
        for (let frame = 0; frame < 60; frame++) {
          sim.step();
          const { points, length } = ropePath(bucket, door, wheel);
          const eye = points[points.length - 1];
          const angle = bearing(initial) + trapdoorPose(door).angle;
          expect(points[0]).toEqual(getLinkPortPos(bucket, 'rope'));
          expect(eye.x).toBeCloseTo(pivot.x + distance(initial, pivot) * Math.cos(angle));
          expect(eye.y).toBeCloseTo(pivot.y + distance(initial, pivot) * Math.sin(angle));
          expect(Math.abs(length - rest.length)).toBeLessThan(0.02);
          expect(Math.min(...points.map(p => distance(p, wheel)))).toBeCloseTo(24);
          expect(Math.min(...points.map(p => p.y))).toBeLessThan(wheel.y - 23);
          if (door.animProgress! > 0 && door.animProgress! < 1) movingFrames++;
        }
        expect(movingFrames).toBeGreaterThan(10);
        expect(door.animProgress).toBe(1);
        expect(bucket.y - bucketStart.y).toBeGreaterThan(55);
        expect(wheel.spinAngle! * (mirrored ? -1 : 1)).toBeGreaterThan(2);
      } finally {
        sim.destroy();
      }
    });
  }

  it('rings the finale bell when the sliding pin is pulled by the loaded bucket', () => {
    const finale = CAMPAIGN_LEVELS.find(l => l.slug === 'the-grand-machine')!;
    const sim = new PhysicsSimulation([...finale.parts, ...finale.solutionParts!], [...finale.links, ...finale.solutionLinks!]);
    try {
      const bucket = sim.getStates().find(p => p.type === 'bucket')!;
      const wheel = sim.getStates().find(p => p.type === 'pulley')!;
      const bell = sim.getStates().find(p => p.type === 'bell')!;
      const rest = ropePath(bucket, bell, wheel);
      for (let frame = 0; frame < 300; frame++) {
        sim.step();
        const path = ropePath(bucket, bell, wheel);
        expect(Math.abs(path.length - rest.length)).toBeLessThan(0.02);
        expect(sim.isWon()).toBe(bucket.animProgress! >= 0.5);
      }
      for (const type of ['switch', 'sensor', 'trapdoor', 'bucket']) {
        expect(sim.getStates().find(p => p.type === type)?.triggered, type).toBe(true);
      }
      expect(sim.isWon()).toBe(true);
      expect(getLinkPortPos(bucket, 'rope').y - rest.points[0].y).toBeGreaterThan(15);
      expect(wheel.spinAngle).toBeLessThan(0);
    } finally {
      sim.destroy();
    }
  });

  it('keeps direct links and overlapping pulley previews finite', () => {
    const bucket = level.parts.find(p => p.type === 'bucket')!;
    const door: RuntimePartState = { ...level.parts.find(p => p.type === 'trapdoor')!, animProgress: 0.6 };
    const wheel = { ...level.parts.find(p => p.type === 'pulley')!, ...getLinkPortPos(bucket, 'rope') };
    const direct = ropePath(bucket, door);
    expect(direct.length).toBeGreaterThan(0);
    expect(direct.wheelPhase).toBe(0);
    expect(Number.isFinite(ropePath(bucket, door, wheel).length)).toBe(true);
  });
});

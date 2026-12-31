import { Point, RuntimePartState } from '../types/game';
import { airflow } from './drives';
import { fusePoint } from './geometry';
import { getPartDimensions } from './partCatalog';

export const burnSeconds = (width: number) => width / 80;
// The wick turns with the candle. The flame rises vertically from its tip.
export const wick = (p: RuntimePartState) => ({
  x: p.x + 30 * Math.sin(p.angle), y: p.y - 30 * Math.cos(p.angle),
});
export function flame(p: RuntimePartState) {
  const { x, y } = wick(p);
  return { x, y: y - 10 };
}
export const inReach = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) <= 32;
export const rocketTail = (p: RuntimePartState, length = 44): Point => ({
  x: p.x - length * Math.sin(p.angle), y: p.y + length * Math.cos(p.angle),
});

// A candle needs a fresh ignition after a gust. Once lit, a fuse carries
// its own spark, even if the candle goes out half way through.
export function advanceFire(parts: RuntimePartState[], dt: number, heat: Point[] = []) {
  const sparks = [...heat];
  for (const p of parts) {
    if (p.type === 'rocket' && p.powered) sparks.push(rocketTail(p, 56));
  }
  const relight: RuntimePartState[] = [];
  for (const p of parts) {
    if (p.type !== 'candle') continue;
    const tip = flame(p);
    const gust = parts.find(f => (f.type === 'fan' || f.type === 'bellows') && f.powered && airflow(f, tip) > 0);
    if (gust) {
      if (p.powered) {
        p.burstAge = 0;
        p.wickSmoke = { ...wick(p), angle: gust.angle + (gust.flipped ? Math.PI : 0) };
      }
      p.powered = false;
    } else if (p.powered) {
      p.spinAngle = (p.spinAngle ?? 0) + dt;
      sparks.push(tip);
    } else relight.push(p);
  }
  const fuses = parts.filter(p => p.type === 'fuse' && !p.triggered);
  // Only the terminal flash can light the next fuse. Collect it for one
  // tick so chained delays do not depend on the order parts were placed.
  const flashes: Point[] = [];
  for (const p of fuses) {
    if (!p.powered && !sparks.some(s => inReach(s, fusePoint(p, 0)))) continue;
    const duration = burnSeconds(getPartDimensions(p.type, p.props).width);
    const progress = (p.animProgress ?? 0) + dt / duration;
    p.triggered = progress >= 1 - 1e-9;
    p.powered = !p.triggered;
    p.animProgress = p.triggered ? 1 : progress;
    if (p.triggered) {
      p.burstAge = 0;
      flashes.push(fusePoint(p, 1));
    }
  }
  for (const p of fuses) {
    if (p.powered) sparks.push(fusePoint(p, p.animProgress!));
    else if (!p.triggered && flashes.some(s => inReach(s, fusePoint(p, 0)))) p.powered = true;
  }
  sparks.push(...flashes);
  for (const p of relight) {
    if (sparks.some(s => inReach(s, flame(p)))) p.powered = true;
  }
  return sparks;
}

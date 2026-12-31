import { PartLink, Point, RuntimePartState } from '../types/game';
import { DOOR_SWING, getLinkPortPos, trapdoorPose } from './geometry';
import { isPullTarget, PART_CATALOG } from './partCatalog';

const wheelRadius = PART_CATALOG.pulley.radius!;
const crankLength = 46;
const tau = Math.PI * 2;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const radial = (center: Point, radius: number, angle: number) => ({
  x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle),
});

// Pull on the back of the hinge. Lifting the free end would close the door.
// Orient the crank for maximum leverage halfway through its swing.
function crankEye(door: RuntimePartState, guide: Point, wheelSide: number) {
  const { hinge, angle, dir } = trapdoorPose(door);
  const bearing = Math.atan2(guide.y - hinge.y, guide.x - hinge.x);
  const tangent = wheelSide * Math.asin(Math.min(1, wheelRadius / distance(hinge, guide)));
  const rest = bearing + tangent - dir * (Math.PI + DOOR_SWING) / 2;
  return radial(hinge, crankLength, rest + angle);
}

// From the tied end to the wheel. The bow fades to zero slope at the
// tangent so the rope seats smoothly in the groove, even under slack.
function span(a: Point, b: Point, pull: number, slack = 0) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = Math.max(1, distance(a, b));
  const gravity = dx / length;
  const sway = -Math.sign(dx) * Math.sin(pull * Math.PI * 3) * (1 - pull) * 0.025;
  const curve = Math.min(290, length) * (gravity * (0.008 + 0.055 * (1 - pull) ** 3) + sway);
  const bow = curve + (Math.sign(curve) || 1) * slack;
  const steps = Math.max(8, Math.ceil(length / 16));
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const offset = bow * 6.75 * t * (1 - t) ** 2 / length;
    points.push({ x: a.x + dx * t - dy * offset, y: a.y + dy * t + dx * offset });
  }
  return points;
}

export function ropePath(
  source: RuntimePartState, target: RuntimePartState,
  guides: RuntimePartState | RuntimePartState[] = [], link?: PartLink,
  fixedTurns?: number[]
) {
  const wheels = Array.isArray(guides) ? guides : [guides];
  const start = getLinkPortPos(source, 'rope', link?.fromSide);
  const port = getLinkPortPos(target, 'rope', link?.toSide);
  // A direct line is a tether. A pulley redirects the falling bucket's pull.
  const counterweight = source.type === 'bucket' && wheels.length > 0 && isPullTarget(target.type);
  const hinge = counterweight && target.type === 'trapdoor' ? port : undefined;
  const pull = counterweight ? source.animProgress ?? 0 : 1;
  const turns = fixedTurns ?? wheels.map((wheel, i) => {
    const prev = wheels[i - 1] ?? start, next = wheels[i + 1] ?? port;
    if (counterweight && wheels.length === 1) return source.winding ?? (start.x <= port.x ? 1 : -1);
    const cross = (wheel.x - prev.x) * (next.y - wheel.y) - (wheel.y - prev.y) * (next.x - wheel.x);
    return cross < 0 ? -1 : 1;
  });
  const end = hinge
    ? crankEye(target, wheels.at(-1)!, -turns.at(-1)!)
    : counterweight ? { x: port.x, y: port.y - 16 * pull * pull * (3 - 2 * pull) } : port;

  // Signed radii give the common outside tangent for like turns and
  // the inside tangent for a change of direction, including S bends.
  const nodes = [start, ...wheels, end];
  const radii = [0, ...turns.map(turn => turn * wheelRadius), 0];
  const spans = nodes.slice(1).map((b, i) => {
    const a = nodes[i];
    const slope = (radii[i] - radii[i + 1]) / Math.max(1, distance(a, b));
    const angle = Math.atan2(b.y - a.y, b.x - a.x) - Math.acos(Math.max(-1, Math.min(1, slope)));
    return { a: radial(a, radii[i], angle), b: radial(b, radii[i + 1], angle), angle };
  });
  const support = spans[0].b;
  const exit = spans.at(-1)!.a;
  let points = span(start, support, pull);
  const firstLeg = points.length;
  let lastLeg = 0;
  const phases: number[] = [];
  for (const [i, wheel] of wheels.entries()) {
    const turn = turns[i];
    const from = spans[i].angle + (turn < 0 ? Math.PI : 0);
    const delta = turn * (spans[i + 1].angle - spans[i].angle);
    const arc = ((delta % tau + tau) % tau) * turn;
    phases.push(from - turn * pathLength(points) / wheelRadius);
    const steps = Math.ceil(Math.abs(arc) * 10);
    for (let j = 1; j < steps; j++) points.push(radial(wheel, wheelRadius, from + arc * j / steps));
    const next = spans[i + 1];
    lastLeg = points.length;
    points.push(...span(next.b, next.a, pull).reverse());
  }
  const length = pathLength(points);
  if (source.ropeLength) points = takeUpSlack(points, start, support, pull, source.ropeLength - length);
  return { points, length: source.ropeLength ? pathLength(points) : length,
    counterweight, hinge, wheelPhase: phases[0] ?? 0, phases, turns, support, exit, firstLeg, lastLeg };
}

function takeUpSlack(points: Point[], start: Point, support: Point, pull: number, slack: number) {
  // A real pail can rebound at the end of the pull. Bow the hanging leg
  // to absorb the slack without moving either knot or the pulley contact.
  if (slack > 0.01) {
    const leg = span(start, support, pull);
    const rest = points.slice(leg.length);
    const needed = slack + pathLength(leg);
    let low = 0, high = needed;
    for (let i = 0; i < 16; i++) {
      const mid = (low + high) / 2;
      if (pathLength(span(start, support, pull, mid)) < needed) low = mid;
      else high = mid;
    }
    points = span(start, support, pull, low).concat(rest);
  }
  return points;
}

// Keep the entry and exit guides on the same rim points as the build preview.
// A swinging load can pass the wheel without winding an extra turn onto it.
export function guidedPath(rest: ReturnType<typeof ropePath>, start: Point, end: Point) {
  const first = span(start, rest.support, 1);
  const last = span(end, rest.exit, 1).reverse();
  const points = first.concat(rest.points.slice(rest.firstLeg, rest.lastLeg), last);
  return takeUpSlack(points, start, rest.support, 1, rest.length - pathLength(points));
}

function pathLength(points: Point[]) {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += distance(points[i - 1], points[i]);
  return length;
}

// Nearest point on the actual curved braid, in the open part of the jaws.
// Used for both the build preview and the instant the blades close.
export function bladeContact(blades: RuntimePartState, path: Point[]) {
  const x = Math.cos(blades.angle), y = Math.sin(blades.angle);
  const center = { x: blades.x + x * 13, y: blades.y + y * 13 };
  return cordContact(center, path, (u, v) => ((u * x + v * y) / 21) ** 2 + ((u * y - v * x) / 12) ** 2);
}

export function cordContact(center: Point, path: Point[], metric: (u: number, v: number) => number) {
  let best: { index: number; point: Point; score: number } | undefined;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = ((center.x - a.x) * dx + (center.y - a.y) * dy) / (dx * dx + dy * dy || 1);
    const fraction = Math.max(0, Math.min(1, t));
    const point = { x: a.x + fraction * dx, y: a.y + fraction * dy };
    const u = point.x - center.x, v = point.y - center.y;
    const score = metric(u, v);
    if (score <= 1 && (!best || score < best.score)) best = { index: i, point, score };
  }
  return best;
}

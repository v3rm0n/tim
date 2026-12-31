import RAPIER from '@dimforge/rapier2d-compat';
import { BOARD_HEIGHT, BOARD_WIDTH, FRAME_THICKNESS, PartLink, Point, PPM, RuntimePartState } from '../types/game';
import { getLinkPortPos } from './geometry';
import { isPullTarget, PART_CATALOG } from './partCatalog';
import { routeIds } from './linkTargets';
import { guidedPath, ropePath } from './rope';

export interface CordView {
  points: Point[];
  // After a cut, both lists start at a knot and end at a loose tip.
  tail?: Point[];
  looseEnd?: boolean;
  reversed?: boolean;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const copy = (p: Point) => ({ x: p.x, y: p.y });
const lerp = (a: Point, b: Point, t: number) => ({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });

// Nearest point on the actual curved braid, in the open part of the jaws.
// Used for both the build preview and the instant the blades close.
export function bladeContact(blades: RuntimePartState, path: Point[]) {
  const x = Math.cos(blades.angle), y = Math.sin(blades.angle);
  const center = { x: blades.x + x * 13, y: blades.y + y * 13 };
  return cordContact(center, path, (u, v) => ((u * x + v * y) / 21) ** 2 + ((u * y - v * x) / 12) ** 2);
}

function cordContact(center: Point, path: Point[], metric: (u: number, v: number) => number) {
  let best: { index: number; point: Point; score: number } | undefined;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = ((center.x - a.x) * dx + (center.y - a.y) * dy) / (dx * dx + dy * dy || 1);
    const point = lerp(a, b, Math.max(0, Math.min(1, t)));
    const u = point.x - center.x, v = point.y - center.y;
    const score = metric(u, v);
    if (score <= 1 && (!best || score < best.score)) best = { index: i, point, score };
  }
  return best;
}

// Lightweight cord particles for sag and loose ends. The load itself is
// constrained by Rapier, so releasing it preserves its velocity and contacts.
class Strand {
  private previous: Point[];
  private lengths: number[];
  constructor(readonly points: Point[]) {
    this.previous = points.map(copy);
    this.lengths = points.slice(1).map((p, i) => distance(p, points[i]));
  }

  // Release stored tension across the cut, so even a perfectly vertical
  // strand curls and settles instead of balancing on its end.
  recoil() {
    const n = this.points.length - 1;
    const a = this.points[0], b = this.points[n];
    const scale = 3 / (distance(a, b) || 1);
    for (let i = 1; i <= n; i++) {
      const impulse = scale * (i / n) ** 2;
      this.previous[i].x += (b.y - a.y) * impulse;
      this.previous[i].y -= (b.x - a.x) * impulse;
    }
  }

  step(dt: number, anchor: Point, end?: Point) {
    const pts = this.points;
    const last = pts.length - 1;
    for (let i = 1; i <= last; i++) {
      const p = pts[i], prev = this.previous[i];
      const vx = (p.x - prev.x) * 0.975, vy = (p.y - prev.y) * 0.975;
      prev.x = p.x;
      prev.y = p.y;
      p.x += vx;
      p.y += vy + 11.5 * PPM * dt * dt;
    }
    Object.assign(pts[0], copy(anchor));
    if (end) Object.assign(pts[last], copy(end));
    for (let pass = 0; pass < 12; pass++) {
      for (let i = 1; i <= last; i++) {
        const a = pts[i - 1], b = pts[i];
        const moveA = i > 1, moveB = i !== last || !end;
        const factor = (1 - this.lengths[i - 1] / (distance(a, b) || 1)) * (moveA && moveB ? 0.5 : 1);
        const dx = (b.x - a.x) * factor, dy = (b.y - a.y) * factor;
        if (moveA) { a.x += dx; a.y += dy; }
        if (moveB) {
          b.x = Math.max(FRAME_THICKNESS, Math.min(BOARD_WIDTH - FRAME_THICKNESS, b.x - dx));
          b.y = Math.max(FRAME_THICKNESS, Math.min(BOARD_HEIGHT - FRAME_THICKNESS, b.y - dy));
        }
      }
    }
  }
}

interface Cord {
  from: RuntimePartState;
  to: RuntimePartState;
  link: PartLink;
  wheels: RuntimePartState[];
  released?: boolean;
  routed?: {
    rest: ReturnType<typeof ropePath>;
    bodies: (RAPIER.RigidBody | undefined)[];
    stops: RAPIER.ImpulseJoint[];
    legs: number[];
  };
  joint?: RAPIER.ImpulseJoint;
  counterweight?: {
    pin: RAPIER.RigidBody;
    load: RAPIER.RigidBody;
    rest: ReturnType<typeof ropePath>;
    released: boolean;
  };
  strand?: Strand;
  tail?: Strand;
}

export class Tethers {
  readonly views = new Map<string, CordView>();
  private cords = new Map<string, Cord>();

  constructor(private world: RAPIER.World) {}

  add(link: PartLink, states: Map<string, RuntimePartState>, bodyOf: (id: string) => RAPIER.RigidBody | undefined) {
    const from = states.get(link.fromId), to = states.get(link.toId);
    if (!from || !to || from === to) return;
    const wheels = routeIds(link).map(id => states.get(id)).filter((w): w is RuntimePartState => w?.type === 'pulley');
    const cord: Cord = { from, to, wheels, link };
    const rest = ropePath(from, to, wheels, link);
    const start = rest.points[0], end = rest.points.at(-1)!;
    const fixed = (p: Point) => this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(p.x / PPM, p.y / PPM));
    const local = (p: Point, body: RAPIER.RigidBody) => ({
      x: p.x / PPM - body.translation().x, y: p.y / PPM - body.translation().y,
    });
    const load = bodyOf(from.id);
    if (load && from.type === 'bucket' && isPullTarget(to.type)) {
      const pin = fixed(rest.support);
      const joint = RAPIER.JointData.rope(Math.max(1, distance(rest.support, start)) / PPM, { x: 0, y: 0 }, local(start, load));
      cord.joint = this.world.createImpulseJoint(joint, pin, load, true);
      from.ropeLength = rest.length;
      from.winding = start.x <= getLinkPortPos(to, 'rope').x ? 1 : -1;
      cord.counterweight = { pin, load, rest, released: false };
    } else if (wheels.length) {
      const bodies = [load, bodyOf(to.id)];
      const legs = [distance(start, rest.support), distance(end, rest.exit)];
      // A knot cannot wind through a pulley. Reserve the opposite knot's
      // clearance and let Rapier enforce the hard stop even at high speed.
      const stops: RAPIER.ImpulseJoint[] = [];
      bodies.forEach((body, i) => {
        if (!body) return;
        const other = 1 - i;
        const clearance = (i ? from : to).type === 'steel_ball' ? 50 : 40;
        const travel = bodies[other] ? Math.max(0, legs[other] - clearance) : 0;
        const limit = RAPIER.JointData.rope(Math.max(1, legs[i] + travel) / PPM,
          { x: 0, y: 0 }, local(i ? end : start, body));
        stops.push(this.world.createImpulseJoint(limit, fixed(i ? rest.exit : rest.support), body, true));
      });
      cord.routed = { rest, bodies, stops, legs };
      this.views.set(link.id, { points: rest.points });
    } else {
      const a = load ?? fixed(start), b = bodyOf(to.id) ?? fixed(end);
      const length = distance(start, end);
      const joint = RAPIER.JointData.rope(Math.max(1, length) / PPM, local(start, a), local(end, b));
      cord.joint = this.world.createImpulseJoint(joint, a, b, true);
      const n = Math.max(2, Math.ceil(length / 14));
      cord.strand = new Strand(Array.from({ length: n + 1 }, (_, i) => lerp(start, end, i / n)));
      this.views.set(link.id, { points: cord.strand.points });
    }
    this.cords.set(link.id, cord);
  }

  // Rapier handles direct joints. Over guides, both legs share one length
  // budget. Apply the same tension along each tangent, including the torque
  // at a beam end. A shortening line can go slack but never pushes a load.
  constrain(dt: number) {
    for (const cord of this.cords.values()) {
      if (!cord.routed || cord.tail || cord.released) continue;
      const { rest, bodies } = cord.routed;
      const lengths = cord.routed.legs;
      let inverseMass = 0, speed = 0, extension = 0;
      const legs = bodies.map((body, i) => {
        if (!body) return;
        const beam = (i ? cord.to : cord.from).type === 'seesaw';
        const knot = i ? getLinkPortPos(cord.to, 'rope', cord.link.toSide) : getLinkPortPos(cord.from, 'rope', cord.link.fromSide);
        const support = i ? rest.exit : rest.support;
        const d = Math.max(1, distance(knot, support));
        extension += d - lengths[i];
        const x = (knot.x - support.x) / d, y = (knot.y - support.y) / d;
        const point = { x: knot.x / PPM, y: knot.y / PPM };
        const center = body.worldCom();
        const lever = (point.x - center.x) * y - (point.y - center.y) * x;
        const v = body.linvel();
        speed += v.x * x + v.y * y + body.angvel() * lever;
        inverseMass += (beam ? 0 : body.invMass()) + (lever * body.effectiveWorldInvInertiaSqrt()) ** 2;
        return { body, x, y, point };
      });
      const excess = extension / PPM;
      const correction = Math.min(3, excess * (excess < 0 ? 1 : 0.3) / dt);
      const impulse = Math.min(12, (speed + correction) / Math.max(0.01, inverseMass));
      if (impulse > 0) for (const leg of legs) {
        if (leg) leg.body.applyImpulseAtPoint({ x: -leg.x * impulse, y: -leg.y * impulse }, leg.point, true);
      }
    }
  }

  private detach(cord: Cord) {
    if (cord.joint) this.world.removeImpulseJoint(cord.joint, true);
    for (const stop of cord.routed?.stops ?? []) this.world.removeImpulseJoint(stop, true);
    cord.joint = undefined;
    cord.routed = undefined;
  }

  pop(balloon: RuntimePartState) {
    for (const [id, cord] of this.cords) {
      if (cord.from !== balloon && cord.to !== balloon) continue;
      const view = this.views.get(id);
      if (!view) continue;
      if (cord.released) {
        this.views.delete(id);
        this.cords.delete(id);
        continue;
      }
      if (cord.tail) {
        // Only the half attached to the surviving knot remains.
        if (cord.from === balloon) cord.strand = cord.tail;
        cord.tail = undefined;
      } else {
        this.detach(cord);
        const points = view.points.map(copy);
        if (cord.from === balloon) points.reverse();
        cord.strand = new Strand(points);
        cord.strand.recoil();
      }
      cord.released = true;
      this.views.set(id, { points: cord.strand!.points, looseEnd: true, reversed: cord.from === balloon });
    }
  }

  cut(tool: RuntimePartState | Point) {
    for (const [id, cord] of this.cords) {
      if (cord.tail || cord.released) continue;
      const path = this.views.get(id)?.points ?? ropePath(cord.from, cord.to, cord.wheels, cord.link).points;
      const hit = 'type' in tool ? bladeContact(tool, path)
        : cordContact(tool, path, (u, v) => (u * u + v * v) / 100);
      if (!hit) continue;
      this.detach(cord);
      cord.from.released = cord.to.released = true;
      cord.from.ropeLength = undefined;
      const left = path.slice(0, hit.index).map(copy);
      const right = path.slice(hit.index).reverse().map(copy);
      left.push(copy(hit.point));
      right.push(copy(hit.point));
      cord.strand = new Strand(left);
      cord.tail = new Strand(right);
      cord.strand.recoil();
      cord.tail.recoil();
      this.views.set(id, { points: left, tail: right });
    }
  }

  // The crank or sliding pin sets the available travel. Once loaded,
  // gravity pays out the line. A shelf under the bucket can stop the pull.
  private pull(cord: Cord) {
    const { from, to, wheels, counterweight } = cord;
    if (!counterweight || !cord.joint || !from.triggered) return;
    const { pin, load, rest } = counterweight;
    const knot = getLinkPortPos(from, 'rope');
    const path = (t: number) => ropePath({ ...from, ropeLength: undefined, animProgress: t },
      { ...to, animProgress: t * t * (3 - 2 * t) }, wheels, cord.link, rest.turns);
    if (!counterweight.released) {
      const travel = Math.max(0, Math.min(from.props?.ropeDrop ?? Infinity, rest.length - path(1).length));
      const length = distance(rest.support, knot) + travel;
      const joint = RAPIER.JointData.rope(Math.max(1, length) / PPM, { x: 0, y: 0 }, cord.joint.anchor2());
      this.world.removeImpulseJoint(cord.joint, true);
      cord.joint = this.world.createImpulseJoint(joint, pin, load, true);
      counterweight.released = true;
    }
    // Find the crank position that takes up exactly the measured displacement.
    let low = from.animProgress ?? 0, high = 1;
    if (low >= 1) return;
    if (path(1).length >= rest.length - 0.1) low = 1;
    else {
      for (let i = 0; i < 13; i++) {
        const mid = (low + high) / 2;
        if (path(mid).length > rest.length) low = mid;
        else high = mid;
      }
    }
    from.animProgress = low;
    if (to.type === 'trapdoor') to.animProgress = Math.max(to.animProgress ?? 0, low * low * (3 - 2 * low));
    const phases = path(low).phases;
    wheels.forEach((wheel, i) => { wheel.spinAngle = phases[i] - rest.phases[i]; });
  }

  step(dt: number) {
    for (const [id, cord] of this.cords) {
      const { from, to, wheels, strand, tail, routed, link } = cord;
      if (!strand) {
        if (routed) {
          const { rest } = routed;
          const start = getLinkPortPos(from, 'rope', link.fromSide);
          const end = getLinkPortPos(to, 'rope', link.toSide);
          const travel = routed.legs[0] - distance(start, rest.support);
          wheels.forEach((w, i) => { w.spinAngle = rest.turns[i] * travel / PART_CATALOG.pulley.radius!; });
          this.views.set(id, { points: guidedPath(rest, start, end) });
        } else this.pull(cord);
        continue;
      }
      const a = getLinkPortPos(from, 'rope', link.fromSide);
      const b = cord.counterweight ? ropePath(from, to, wheels, link).points.at(-1)! : getLinkPortPos(to, 'rope', link.toSide);
      if (cord.released) strand.step(dt, from.popped ? b : a);
      else {
        strand.step(dt, a, tail ? undefined : b);
        tail?.step(dt, b);
      }
    }
  }
}

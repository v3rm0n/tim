import R from '@dimforge/rapier2d/rapier.js';
import {
  CHASSIS,
  FIXED_DT as DT,
  MATERIALS,
  PPM,
  WALL_THICKNESS as T,
  emptyLedger,
  type Box,
  type WallConveyor,
  type CabinetBlueprint,
  type CabinetFixture,
  type CabinetPilotState,
  type DeployedCabinet,
  type FactoryItemKind as Kind,
  type FactoryWall,
  type FailureProfile,
  type Arrival,
  type Point,
} from './types';
import { isExit, isIntake, portBox, toWorld, wallSegments } from './chassisGeometry';

interface Item {
  id: number;
  kind: Kind;
  body: R.RigidBody;
  owner?: Cabinet;
  heatSec: number;
  born: number;
  stationary: number;
}
interface Fixture extends CabinetFixture {
  body?: R.RigidBody;
  active: boolean;
  offset: number;
}
interface Cabinet extends DeployedCabinet {
  walls: R.Collider[];
  ledger: ReturnType<typeof emptyLedger>;
  fixtures: Fixture[];
  shutters: Map<string, R.Collider>;
  reliefUntil: number;
  lastFeed: number;
  arrivals: Arrival[];
  history: FailureProfile;
}
interface Delivery {
  id: number;
  kind: Kind;
  cabinetId: string;
  portId: string;
  tick: number;
  latency: number;
}
const meters = ({ x, y }: Point) => ({ x: x / PPM, y: y / PPM });
function position(body: R.RigidBody) {
  const { x, y } = body.translation();
  return { x: x * PPM, y: y * PPM };
}
function local(c: Point, item: Item) {
  const p = position(item.body);
  return { x: p.x - c.x, y: p.y - c.y };
}
function contains(b: Box, p: Point, margin = 0) {
  const a = b.angle ?? 0,
    dx = p.x - b.x,
    dy = p.y - b.y;
  return (
    Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) <= b.width / 2 + margin &&
    Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) <= b.height / 2 + margin
  );
}
function interior(c: Cabinet, p: Point) {
  const { width, height } = CHASSIS[c.blueprint.chassis];
  return p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height;
}
function rectangle(b: Box) {
  return R.ColliderDesc.cuboid(b.width / (2 * PPM), b.height / (2 * PPM))
    .setRotation(b.angle ?? 0)
    .setFriction(0.45);
}
const at = (d: R.ColliderDesc, p: Point) => d.setTranslation(p.x / PPM, p.y / PPM);

export class FactorySimulation {
  private world = new R.World({ x: 0, y: 10 });
  private readonly items = new Map<number, Item>();
  private readonly cabinets: Cabinet[] = [];
  private readonly wall: FactoryWall;
  private readonly tray: { id: number; kind: Kind; heatSec: number }[] = [];
  private readonly caught: Record<string, Partial<Record<Kind, number>>> = {};
  private events: Delivery[] = [];
  private nextId = 1;
  // A geode commits two additional slots before entering the world. The
  // impact can then replace it atomically even at peak wall occupancy.
  private reserved = 0;
  private fits(kind: Kind) {
    return (
      this.items.size + this.tray.length + this.reserved + (kind === 'raw_geode' ? 3 : 1) <=
      this.maxActiveItems
    );
  }
  private phase = 0.8;
  private tick = 0;
  readonly maxActiveItems: number;
  baseRPM: number;
  supplyTorque: number;
  private readonly ramps: R.Collider[] = [];
  private readonly conveyors: R.Collider[] = [];
  private readonly catcherShutters = new Map<string, R.Collider>();
  private gutterCount = 0;
  get currentTick() {
    return this.tick;
  }
  get loadTorque() {
    return this.load;
  }
  private load = 0;
  get actualRPM() {
    return this.baseRPM * (this.loadTorque ? Math.min(1, this.supplyTorque / this.loadTorque) : 1);
  }
  constructor(source: FactoryWall | CabinetBlueprint) {
    this.wall = structuredClone(
      'cabinets' in source ? source : { cabinets: [{ id: 'bench', x: 0, y: 0, blueprint: source }] },
    );
    this.world.timestep = DT;
    this.maxActiveItems = this.wall.maxActiveItems ?? 256;
    this.baseRPM = this.wall.baseRPM ?? 60;
    this.supplyTorque = this.wall.supplyTorque ?? 10;
    for (const deployment of this.wall.cabinets) this.cabinets.push(this.buildCabinet(deployment));
    for (const b of this.wall.ramps ?? []) this.ramps.push(this.world.createCollider(at(rectangle(b), b)));
    for (const b of this.wall.conveyors ?? []) this.buildConveyor(b);
    for (const b of this.wall.catchers ?? []) {
      if (!b.shutterPeriod || !b.shutterDuration) continue;
      const lid = { x: b.x, y: b.y - b.height / 2, width: b.width, height: 12 };
      this.catcherShutters.set(b.id, this.world.createCollider(at(rectangle(lid), lid).setEnabled(false)));
    }
  }
  private buildCabinet(deployment: DeployedCabinet) {
    const c: Cabinet = {
      ...deployment,
      walls: [],
      ledger: emptyLedger(),
      fixtures: [],
      shutters: new Map(),
      reliefUntil: 0,
      lastFeed: -Infinity,
      arrivals: [],
      history: [],
    };

    const bp = c.blueprint;
    for (const b of wallSegments(bp))
      c.walls.push(this.world.createCollider(at(rectangle(b), toWorld(c, b))));
    for (const p of bp.ports.filter(isExit)) {
      const b = portBox(bp, p);
      const shutter = this.world.createCollider(at(rectangle(b), toWorld(c, b)).setEnabled(false));
      c.shutters.set(p.id, shutter);
    }
    for (const spec of bp.fixtures) {
      const f: Fixture = { ...spec, active: false, offset: 0 };
      c.fixtures.push(f);
      if (['magnet', 'fan', 'pressure_switch', 'focal_lamp'].includes(f.kind)) continue;
      if (f.kind === 'conveyor' || f.kind === 'cam_hammer') this.load += f.loadTorque ?? 1;
      const moving = f.kind === 'input_gate' || f.kind === 'cam_hammer';
      const desc = moving ? R.RigidBodyDesc.kinematicPositionBased() : R.RigidBodyDesc.fixed();
      if (f.kind === 'input_gate') f.offset = -f.width;
      f.body = this.world.createRigidBody(
        desc.setTranslation((c.x + f.x + f.offset) / PPM, (c.y + f.y) / PPM),
      );
      this.world.createCollider(
        rectangle(f).setRestitution(f.kind === 'anvil' || f.kind === 'plank' ? 1 : 0),
        f.body,
      );
    }
    return c;
  }
  deliveryCounters() {
    return { tick: this.tick, caught: structuredClone(this.caught), gutterCount: this.gutterCount };
  }
  getWallConfig(): FactoryWall {
    return structuredClone({ ...this.wall, baseRPM: this.baseRPM, supplyTorque: this.supplyTorque });
  }
  setSpawners(spawners: NonNullable<FactoryWall['spawners']>) {
    this.wall.spawners = structuredClone(spawners);
  }
  addCabinet(deployment: DeployedCabinet) {
    if (this.cabinets.some((c) => c.id === deployment.id)) throw new RangeError('Duplicate cabinet');
    const copy = structuredClone(deployment);
    this.cabinets.push(this.buildCabinet(copy));
    this.wall.cabinets.push(copy);
  }
  removeCabinet(id: string) {
    const old = this.cabinet(id);
    this.drainCabinetToRecoveryTray(id);
    this.detach(old);
    const index = this.cabinets.indexOf(old);
    this.wall.cabinets.splice(index, 1);
    this.cabinets.splice(index, 1);
    this.wall.spawners = this.wall.spawners?.filter((s) => s.cabinetId !== id);
    this.wall.closures = this.wall.closures?.filter((s) => s.cabinetId !== id);
  }
  moveCabinet(id: string, x: number, y: number) {
    const old = this.cabinet(id);
    this.drainCabinetToRecoveryTray(id);
    this.rebuildCabinet(old, old.blueprint, { x, y });
  }
  replaceCabinet(id: string, blueprint: CabinetBlueprint) {
    this.rebuildCabinet(this.cabinet(id), blueprint);
  }
  private rebuildCabinet(old: Cabinet, blueprint: CabinetBlueprint, location?: Point) {
    const id = old.id;
    const index = this.cabinets.indexOf(old);
    const deployment = { ...this.wall.cabinets[index], ...location, blueprint: structuredClone(blueprint) };
    const next = this.buildCabinet(deployment);
    next.ledger = old.ledger;
    next.lastFeed = old.lastFeed;
    for (const i of this.items.values()) if (i.owner === old) i.owner = next;
    for (const [port, shutter] of old.shutters) {
      next.shutters.get(port)?.setEnabled(shutter.isEnabled());
    }
    this.detach(old);
    this.wall.closures = this.wall.closures?.filter((s) => s.cabinetId !== id || next.shutters.has(s.portId));
    this.wall.cabinets[index] = deployment;
    this.cabinets[index] = next;
  }
  private detach(old: Cabinet) {
    for (const shutter of old.shutters.values()) this.world.removeCollider(shutter, true);
    for (const collider of old.walls) this.world.removeCollider(collider, true);
    for (const f of old.fixtures) {
      if (f.body) this.world.removeRigidBody(f.body);
      if (f.kind === 'conveyor' || f.kind === 'cam_hammer') this.load -= f.loadTorque ?? 1;
    }
  }
  private buildConveyor(b: WallConveyor) {
    this.load += b.loadTorque ?? 1;
    return this.conveyors.push(this.world.createCollider(at(rectangle(b), b))) - 1;
  }
  addConveyor(conveyor: WallConveyor) {
    const b = structuredClone(conveyor);
    (this.wall.conveyors ??= []).push(b);
    return this.buildConveyor(b);
  }
  removeConveyor(index: number) {
    if (!Number.isInteger(index) || !this.conveyors[index]) throw new RangeError('Unknown conveyor');
    this.world.removeCollider(this.conveyors.splice(index, 1)[0], true);
    this.load -= this.wall.conveyors!.splice(index, 1)[0].loadTorque ?? 1;
  }
  // Timber chutes are always free, even when workshop stock is exhausted.
  addRamp(ramp: Box) {
    const b = structuredClone(ramp);
    (this.wall.ramps ??= []).push(b);
    return this.ramps.push(this.world.createCollider(at(rectangle(b), b))) - 1;
  }
  removeRamp(index: number) {
    if (!Number.isInteger(index) || !this.ramps[index]) throw new RangeError('Unknown ramp');
    this.world.removeCollider(this.ramps.splice(index, 1)[0], true);
    this.wall.ramps!.splice(index, 1);
  }
  /** Copy the solver's contact caches as well as gameplay state. Handles survive serialization. */
  fork() {
    const copy = new FactorySimulation({
      cabinets: [],
      maxActiveItems: this.maxActiveItems,
      baseRPM: this.baseRPM,
      supplyTorque: this.supplyTorque,
    });
    copy.world.free();
    copy.world = R.World.restoreSnapshot(this.world.takeSnapshot());
    Object.assign(copy.wall, this.getWallConfig());
    copy.load = this.load;
    copy.tick = this.tick;
    copy.phase = this.phase;
    copy.gutterCount = this.gutterCount;
    copy.reserved = this.reserved;
    copy.nextId = this.nextId;
    copy.events = structuredClone(this.events);
    copy.tray.push(...structuredClone(this.tray));
    Object.assign(copy.caught, structuredClone(this.caught));
    const collider = (s: R.Collider) => copy.world.getCollider(s.handle);
    copy.conveyors.push(...this.conveyors.map(collider));
    for (const [id, lid] of this.catcherShutters) copy.catcherShutters.set(id, collider(lid));
    copy.ramps.push(...this.ramps.map(collider));
    for (const { walls, shutters, fixtures, ...data } of this.cabinets) {
      copy.cabinets.push({
        ...structuredClone(data),
        walls: walls.map(collider),
        shutters: new Map([...shutters].map(([id, s]) => [id, collider(s)])),
        fixtures: fixtures.map(({ body, ...f }) => ({
          ...f,
          body: body && copy.world.getRigidBody(body.handle),
        })),
      });
    }
    for (const [id, i] of this.items)
      copy.items.set(id, {
        ...i,
        owner: i.owner && copy.cabinet(i.owner.id),
        body: copy.world.getRigidBody(i.body.handle),
      });
    return copy;
  }
  stateHash() {
    const state = JSON.stringify(
      [
        this.getSnapshot(),
        this.wall.spawners,
        this.wall.closures,
        this.nextId,
        this.baseRPM,
        this.cabinets.map((c) => [c.lastFeed, c.reliefUntil]),
        [...this.items.values()].map((i) => [i.body.linvel(), i.body.angvel(), i.born, i.stationary]),
      ],
      (_, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e7) / 1e7 : v),
    );
    let hash = 0x811c9dc5;
    for (const byte of new TextEncoder().encode(state)) hash = Math.imul(hash ^ byte, 0x01000193);
    return (hash >>> 0).toString(16).padStart(8, '0');
  }
  destroy() {
    this.world.free();
  }
  private cabinet(id: string) {
    const c = this.cabinets.find((c) => c.id === id);
    if (!c) throw new RangeError('Unknown cabinet ' + id);
    return c;
  }
  setShutter(id: string, portId: string, closed: boolean) {
    const shutter = this.cabinet(id).shutters.get(portId);
    if (!shutter) throw new RangeError('Unknown exit ' + portId);
    shutter.setEnabled(closed);
  }
  private create(kind: Kind, p: Point, owner?: Cabinet, born = this.tick) {
    const spec = MATERIALS[kind];
    const body = this.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(p.x / PPM, p.y / PPM)
        .setCcdEnabled(true)
        .setCanSleep(false),
    );
    this.world.createCollider(
      R.ColliderDesc.ball(spec.radius / PPM)
        .setDensity(spec.density)
        .setFriction(spec.friction)
        .setRestitution(spec.restitution)
        .setRestitutionCombineRule(R.CoefficientCombineRule.Multiply),
      body,
    );
    const item: Item = { id: this.nextId++, kind, body, owner, heatSec: 0, born, stationary: 0 };
    this.items.set(item.id, item);
    if (kind === 'raw_geode') this.reserved += 2;
    if (owner) owner.ledger[kind].final++;
    return item;
  }
  private remove(i: Item) {
    if (i.owner) i.owner.ledger[i.kind].final--;
    this.items.delete(i.id);
    if (i.kind === 'raw_geode') this.reserved -= 2;
    this.world.removeRigidBody(i.body);
  }
  /** Initial inventory for experiments, in cabinet-local board units. */
  seedItem(id: string, kind: Kind, p: Point) {
    const c = this.cabinet(id);
    if (!interior(c, p) || !this.fits(kind)) return false;
    c.ledger[kind].initial++;
    this.create(kind, toWorld(c, p), c);
    return true;
  }
  offer(id: string, kind: Kind, portId?: string) {
    const c = this.cabinet(id);
    const port = c.blueprint.ports.find((p) => isIntake(p) && (!portId || p.id === portId));
    if (!port) throw new RangeError('Missing intake');
    const p = toWorld(c, portBox(c.blueprint, port));
    const r = MATERIALS[kind].radius;
    const dx = port.side === 'left' ? 1 : port.side === 'right' ? -1 : 0;
    const dy = port.side === 'top' ? 1 : port.side === 'bottom' ? -1 : 0;
    p.x -= dx * (T / 2 + r);
    p.y -= dy * (T / 2 + r);
    return this.offerArrival(id, {
      kind,
      portId: port.id,
      position: { x: p.x - c.x, y: p.y - c.y },
      velocity: { x: dx * 3, y: dy * 3 },
      angle: 0,
      spin: 0,
      heatSec: 0,
    });
  }
  // Check the current collider set directly. Scene queries can lag by one
  // step after a build edit, or when two nozzles fire on the same tick.
  private nozzleClear(p: Point, radius: number) {
    const ball = new R.Ball(radius / PPM);
    const center = meters(p);
    let clear = true;
    this.world.forEachCollider((c) => {
      if (clear && c.isEnabled() && c.intersectsShape(ball, center, 0)) clear = false;
    });
    return clear;
  }
  private mouthClear(p: Point, radius: number) {
    for (const i of this.items.values()) {
      const q = position(i.body);
      if (Math.hypot(p.x - q.x, p.y - q.y) < radius + MATERIALS[i.kind].radius) return false;
    }
    return true;
  }
  offerArrival(id: string, arrival: Arrival) {
    const { kind, portId, position: origin, velocity, angle, spin, heatSec } = arrival;
    const c = this.cabinet(id),
      row = c.ledger[kind];
    const p = toWorld(c, origin),
      r = MATERIALS[kind].radius;
    c.arrivals.push(structuredClone(arrival));
    row.offered++;
    if (
      !c.blueprint.ports.some((port) => port.id === portId && isIntake(port) && port.width >= 2 * r) ||
      !this.fits(kind) ||
      c.fixtures.some((f) => f.kind === 'input_gate' && f.active) ||
      !this.mouthClear(p, r)
    ) {
      row.rejected++;
      return false;
    }
    row.accepted++;
    c.lastFeed = this.tick;
    const item = this.create(kind, p, c);
    item.heatSec = heatSec;
    item.body.setLinvel(velocity, true);
    item.body.setRotation(angle, true);
    item.body.setAngvel(spin, true);
    return true;
  }
  private signals(c: Cabinet) {
    for (const f of c.fixtures)
      if (f.kind === 'pressure_switch') {
        let count = 0;
        for (const i of this.items.values())
          if (i.owner === c && contains(f, local(c, i)) && Math.abs(i.body.linvel().y) < 1) count++;
        f.active = f.active ? count > (f.release ?? 0) : count >= (f.press ?? 1);
      }
    for (const f of c.fixtures) {
      if (f.kind === 'input_gate') {
        f.active = c.fixtures.some((s) => s.kind === 'pressure_switch' && s.id === f.signal && s.active);
        f.offset = f.active ? 0 : -f.width;
        f.body!.setNextKinematicTranslation(meters(toWorld(c, { x: f.x + f.offset, y: f.y })));
      } else if (f.kind === 'cam_hammer') {
        const stroke = f.stroke ?? 80;
        f.offset = stroke * (this.phase < 0.8 ? 1 - this.phase / 0.8 : (this.phase - 0.8) / 0.2);
        f.body!.setNextKinematicTranslation(meters(toWorld(c, { x: f.x, y: f.y + f.offset })));
      }
    }
  }
  private driveWall(i: Item) {
    const p = position(i.body);
    for (const b of this.wall.conveyors ?? []) {
      const cos = Math.cos(b.angle ?? 0),
        sin = Math.sin(b.angle ?? 0);
      const dx = p.x - b.x,
        dy = p.y - b.y;
      if (
        Math.abs(dx * cos + dy * sin) > b.width / 2 ||
        Math.abs(dy * cos - dx * sin + MATERIALS[i.kind].radius + b.height / 2) >= 3
      )
        continue;
      const v = i.body.linvel();
      const delta = ((b.strength ?? 120) * this.actualRPM) / 60 / PPM - (v.x * cos + v.y * sin);
      i.body.setLinvel({ x: v.x + delta * cos, y: v.y + delta * sin }, true);
    }
  }
  private drive(i: Item, c: Cabinet) {
    const p = local(c, i);
    if (!interior(c, p)) return;
    for (const f of c.fixtures) {
      const v = i.body.linvel();
      if (
        f.kind === 'conveyor' &&
        Math.abs(p.x - f.x) <= f.width / 2 &&
        Math.abs(p.y + MATERIALS[i.kind].radius - f.y + f.height / 2) < 3
      ) {
        i.body.setLinvel({ x: ((f.strength ?? 120) * this.actualRPM) / 60 / PPM, y: v.y }, true);
      } else if (((f.kind === 'magnet' && MATERIALS[i.kind].ferrous) || f.kind === 'fan') && contains(f, p)) {
        const a = f.kind === 'magnet' ? Math.atan2(f.y - p.y, f.x - p.x) : (f.angle ?? 0);
        const dv = ((f.strength ?? 600) * DT) / PPM;
        i.body.setLinvel({ x: v.x + dv * Math.cos(a), y: v.y + dv * Math.sin(a) }, true);
      }
    }
  }
  private heat(i: Item, c?: Cabinet) {
    if (i.kind !== 'rubber_husk' && i.kind !== 'cured_rubber') return;
    const spec = MATERIALS[i.kind];
    const p = c && local(c, i);
    const heated =
      c && p && interior(c, p) && c.fixtures.some((f) => f.kind === 'focal_lamp' && contains(f, p));
    i.heatSec = Math.max(0, i.heatSec + DT * (heated ? 1 : -spec.thermalCoolRate));
    const next =
      i.heatSec > spec.thermalCharSec
        ? 'carbon_charge'
        : i.heatSec + 1e-9 >= spec.thermalCureSec
          ? 'cured_rubber'
          : i.kind;
    if (!c || next === i.kind) return;
    c.ledger[i.kind].consumed++;
    c.ledger[i.kind].final--;
    i.kind = next;
    c.ledger[next].produced++;
    c.ledger[next].final++;
    i.body.collider(0).setRestitution(MATERIALS[next].restitution);
  }
  private crack(i: Item, c: Cabinet, velocity: Point) {
    for (const f of c.fixtures) {
      if (f.kind !== 'anvil' && f.kind !== 'cam_hammer') continue;
      let impulse = 0;
      this.world.contactPair(i.body.collider(0), f.body!.collider(0), (m) => {
        for (let j = 0; j < m.numContacts(); j++) impulse += Math.abs(m.contactImpulse(j));
      });
      if (impulse < MATERIALS.raw_geode.brittleCrackImpulse) continue;
      const p = position(i.body),
        a = f.angle ?? 0;
      c.ledger.raw_geode.consumed++;
      this.remove(i);
      // Space the fragments along the impact face. Retain part of the incoming
      // velocity so the actual contact solver determines each rebound.
      for (const d of [-19, 0, 19]) {
        const kind = d === 19 ? 'raw_crystal' : 'slag_gravel';
        c.ledger[kind].produced++;
        const fragment = this.create(kind, { x: p.x + d * Math.cos(a), y: p.y + d * Math.sin(a) }, c, i.born);
        fragment.body.setLinvel({ x: velocity.x * 0.8, y: velocity.y * 0.8 }, true);
      }
      return true;
    }
    return false;
  }
  private route(i: Item) {
    const c = i.owner;
    if (c) {
      const p = local(c, i);
      if (interior(c, p)) return;
      const exit = c.blueprint.ports.find(
        (port) => isExit(port) && contains(portBox(c.blueprint, port), p, 2),
      );
      if (!exit || c.shutters.get(exit.id)?.isEnabled()) return;
      if (exit.kind === 'relief_throat') c.reliefUntil = this.tick + 60;
      this.events.push({
        id: i.id,
        kind: i.kind,
        cabinetId: c.id,
        portId: exit.id,
        tick: this.tick,
        latency: this.tick - i.born,
      });
      c.ledger[i.kind].delivered++;
      c.ledger[i.kind].final--;
      i.owner = undefined;
      if (
        this.wall.gutterY === undefined &&
        !this.wall.catchers &&
        !this.wall.feeders?.length &&
        !this.wall.bounds &&
        this.cabinets.length === 1
      ) {
        this.remove(i);
        return;
      }
    }
    for (const target of this.cabinets) {
      const p = local(target, i);
      if (!interior(target, p)) continue;
      const intake = target.blueprint.ports.find(
        (port) => isIntake(port) && contains(portBox(target.blueprint, port), p, T),
      );
      if (!intake) continue;
      if (target.fixtures.some((f) => f.kind === 'input_gate' && f.active)) continue;
      i.owner = target;
      target.lastFeed = this.tick;
      target.arrivals.push({
        kind: i.kind,
        portId: intake.id,
        position: p,
        velocity: i.body.linvel(),
        angle: i.body.rotation(),
        spin: i.body.angvel(),
        heatSec: i.heatSec,
      });
      const row = target.ledger[i.kind];
      row.offered++;
      row.accepted++;
      row.final++;
      return;
    }
    const p = position(i.body);
    const catcher = this.wall.catchers?.find(
      (b) => !this.catcherShutters.get(b.id)?.isEnabled() && contains(b, p),
    );
    if (catcher) {
      const counts = (this.caught[catcher.id] ??= {});
      counts[i.kind] = (counts[i.kind] ?? 0) + 1;
      this.remove(i);
    } else if (p.y > (this.wall.gutterY ?? 5000)) {
      this.gutterCount++;
      this.recover(i);
    }
  }
  private recover(i: Item) {
    // A tray transfer leaves this cabinet, but the stock still exists.
    if (i.owner) i.owner.ledger[i.kind].delivered++;
    this.tray.push({ id: i.id, kind: i.kind, heatSec: i.heatSec });
    this.remove(i);
  }
  drainCabinetToRecoveryTray(id: string) {
    const c = this.cabinet(id);
    for (const i of this.items.values()) if (i.owner === c) this.recover(i);
    this.signals(c);
  }
  private pilot(c: Cabinet): CabinetPilotState {
    const blocked = [...c.shutters.values()].some((s) => s.isEnabled());
    const stock = [...this.items.values()].filter((i) => i.owner === c);
    const controlled = blocked && c.fixtures.some((f) => f.kind === 'input_gate');
    if (!controlled && stock.some((i) => i.stationary > (blocked ? 600 : 300))) return 'jammed';
    if (this.tick < c.reliefUntil) return 'relieving';
    if (blocked) return 'blocked';
    if (!stock.length && this.tick - c.lastFeed > 60) return 'starved';
    return 'running';
  }
  step(count = 1) {
    for (let n = 0; n < count; n++) {
      this.events = [];
      for (const s of this.wall.closures ?? []) {
        const closed = this.tick % s.period >= s.period - s.duration;
        this.setShutter(s.cabinetId, s.portId, closed);
      }
      for (const b of this.wall.catchers ?? []) {
        if (b.shutterPeriod && b.shutterDuration)
          this.catcherShutters
            .get(b.id)!
            .setEnabled(this.tick % b.shutterPeriod >= b.shutterPeriod - b.shutterDuration);
      }
      for (const f of this.wall.feeders ?? []) {
        const t = this.tick - (f.offset ?? 0);
        if (t < 0 || t % f.intervalTicks !== 0 || !f.feed.length) continue;
        const kind = f.feed[(t / f.intervalTicks) % f.feed.length];
        if (!this.fits(kind) || !this.nozzleClear(f, MATERIALS[kind].radius)) continue;
        this.create(kind, f).body.setLinvel({ x: f.vx ?? 0, y: f.vy ?? 0 }, true);
      }
      this.phase = (this.phase + (this.actualRPM * DT) / 60) % 1;
      for (const c of this.cabinets) this.signals(c);
      for (const s of this.wall.spawners ?? []) {
        const t = this.tick - (s.offset ?? 0);
        if (t >= 0 && t % s.intervalTicks === 0) {
          const cabinet = this.cabinets.find((c) => c.id === s.cabinetId);
          if (!cabinet) continue; // An open scenario slot has no intake yet.
          const feed = s.feed ?? cabinet.blueprint.feed;
          if (!feed.length) continue;
          this.offer(s.cabinetId, feed[(t / s.intervalTicks) % feed.length]);
        }
      }
      for (const c of this.cabinets) {
        c.history.push({ arrivals: c.arrivals, rpm: this.actualRPM, shutters: this.shutterState(c) });
        c.arrivals = [];
        if (c.history.length > 1800) c.history.shift();
      }
      const velocities = new Map<number, Point>();
      for (const i of this.items.values()) {
        if (i.owner) this.drive(i, i.owner);
        else if (this.conveyors.length) this.driveWall(i);
        if (i.kind === 'raw_geode') velocities.set(i.id, i.body.linvel());
      }
      this.world.step();
      this.tick++;
      for (const i of [...this.items.values()]) {
        const v = i.body.linvel();
        const holding =
          i.owner?.fixtures.some((f) => f.kind === 'input_gate') &&
          [...i.owner.shutters.values()].some((s) => s.isEnabled());
        i.stationary = !holding && Math.hypot(v.x, v.y) < 0.05 ? i.stationary + 1 : 0;
        if (i.owner) {
          if (i.kind === 'raw_geode' && this.crack(i, i.owner, velocities.get(i.id)!)) continue;
        }
        this.heat(i, i.owner);
        this.route(i);
      }
    }
  }
  private shutterState(c: Cabinet) {
    return Object.fromEntries([...c.shutters].map(([id, s]) => [id, s.isEnabled()]));
  }
  captureFailureProfile(id: string) {
    return structuredClone(this.cabinet(id).history);
  }
  /** Small per-step observation for turbo runs. No Rapier objects escape. */
  benchObservation(id: string) {
    const c = this.cabinet(id);
    return {
      pilot: this.pilot(c),
      gateClosed: c.fixtures.some((f) => f.kind === 'input_gate' && f.active),
      stock: [...this.items.values()].filter((i) => i.owner === c).map((i) => i.born),
      deliveries: this.events.filter((d) => d.cabinetId === id).map((d) => ({ ...d })),
    };
  }
  /** Detached renderer data. Mutations never affect the running world. */
  getSnapshot() {
    return structuredClone({
      bounds: this.wall.bounds,
      feeders: this.wall.feeders ?? [],
      conveyors: this.wall.conveyors ?? [],
      catcherShutters: Object.fromEntries([...this.catcherShutters].map(([id, s]) => [id, s.isEnabled()])),
      ramps: this.wall.ramps ?? [],
      catchers: this.wall.catchers ?? [],
      gutterY: this.wall.gutterY,
      tick: this.tick,
      reservedSlots: this.reserved,
      maxActiveItems: this.maxActiveItems,
      activeItemCount: this.items.size,
      actualRPM: this.actualRPM,
      supplyTorque: this.supplyTorque,
      loadTorque: this.loadTorque,
      phase: this.phase,
      deliveries: this.events,
      gutterCount: this.gutterCount,
      recoveryTray: this.tray,
      caught: this.caught,
      cabinets: this.cabinets.map((c) => ({
        id: c.id,
        x: c.x,
        y: c.y,
        blueprint: c.blueprint,
        ledger: c.ledger,
        pilot: this.pilot(c),
        shutters: this.shutterState(c),
        fixtures: c.fixtures.map(({ body, ...f }) => ({ ...f, ...(body ? localPose(c, body) : {}) })),
      })),
      items: [...this.items.values()].map((i) => ({
        id: i.id,
        kind: i.kind,
        cabinetId: i.owner?.id,
        ...position(i.body),
        angle: i.body.rotation(),
        heatSec: i.heatSec,
      })),
    } as const);
  }
}
function localPose(c: Cabinet, b: R.RigidBody) {
  const p = position(b);
  return { x: p.x - c.x, y: p.y - c.y };
}

type LiveSnapshot = ReturnType<FactorySimulation['getSnapshot']>;
type WallFields = 'bounds' | 'feeders' | 'conveyors' | 'catcherShutters';
export type FactorySnapshot = Omit<LiveSnapshot, WallFields> & Partial<Pick<LiveSnapshot, WallFields>>;

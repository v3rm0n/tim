import RAPIER from '@dimforge/rapier2d-compat';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  BoardEdge,
  FRAME_THICKNESS,
  GhostTrail,
  LaserSegment,
  Objective,
  PartInstance,
  PartLink,
  PPM,
  RuntimePartState,
  SimSoundEvent,
} from '../types/game';
import { acceptsWire, getPartDimensions, isStrikeOnlyBell } from './partCatalog';
import { projectedHalfHeight, trapdoorPose, worldToLocal } from './geometry';
import { advanceFire } from './fire';
import { airflow, resolveDrives } from './drives';
import { bladeTip, handlePosition } from './scissors';
import { compatibleLinks, routeIds } from './linkTargets';
import { Mischief, struck } from './mischief';
import { Tethers } from './tethers';
import { computeLasers } from './laser';
import { beyondEdge, edgeBits, ObjectiveTracker } from './objectives';
import { enterHole, walk, windJack } from './workshopToys';
import { Rocketry } from './rockets';

let rapierReady: Promise<void> | null = null;

export function initRapier(): Promise<void> {
  if (!rapierReady) {
    rapierReady = RAPIER.init().catch(error => {
      rapierReady = null;
      throw error;
    });
  }
  return rapierReady;
}

interface DynamicBodyEntry {
  partId: string;
  body: RAPIER.RigidBody;
  prevVx: number;
  prevVy: number;
}

export class PhysicsSimulation {
  private world: RAPIER.World;
  private states: Map<string, RuntimePartState> = new Map();
  private orderedIds: string[] = [];
  private links: PartLink[];
  private tethers: Tethers;
  private mischief: Mischief;
  private rocketry: Rocketry;
  private flashButtons = new Map<string, RAPIER.Collider>();
  private punchTargets = new Map<string, RAPIER.RigidBody>();
  private wheels = new Map<string, RAPIER.RigidBody>();
  private handles = new Map<string, RAPIER.RigidBody[]>();
  private dynamicBodies: Map<string, DynamicBodyEntry> = new Map();
  private seesawBeams: Map<string, RAPIER.RigidBody> = new Map();
  private trapdoorBodies: Map<string, RAPIER.RigidBody> = new Map();
  private springCooldowns: Map<string, number> = new Map();
  private basketDwell: Map<string, number> = new Map();
  private trails: Map<string, GhostTrail> = new Map();
  private laserSegments: LaserSegment[] = [];
  private soundQueue: SimSoundEvent[] = [];
  private stepCount = 0;
  private won = false;
  private winTime = 0;
  private winPos: { x: number; y: number } | null = null;
  private soundCooldowns: Map<string, number> = new Map();
  readonly objectives?: ObjectiveTracker;

  constructor(parts: PartInstance[], links: PartLink[], objectives?: Objective[]) {
    if (objectives?.length) this.objectives = new ObjectiveTracker(objectives);
    this.world = new RAPIER.World({ x: 0, y: 11.5 });
    this.mischief = new Mischief(this.world, ev => this.emitSound(ev));
    this.rocketry = new Rocketry(this.world, ev => this.emitSound(ev));
    this.links = compatibleLinks(parts, links).map(l => ({ ...l }));

    this.createBoardBoundaries();

    for (const part of parts) {
      const state: RuntimePartState = {
        id: part.id,
        type: part.type,
        x: part.x,
        y: part.y,
        angle: part.angle,
        flipped: part.flipped,
        locked: part.locked,
        props: part.props ? { ...part.props } : undefined,
        popped: false,
        tethered: part.type === 'balloon' && this.links.some(l => l.type === 'rope' && (l.fromId === part.id || l.toId === part.id)),
        powered: this.computeInitialPowered(part, this.links),
        triggered: false,
        animProgress: 0,
        spinAngle: 0,
        beamAngle: 0,
        goalTriggered: false,
      };
      this.states.set(part.id, state);
      this.orderedIds.push(part.id);
      this.buildPartBodies(state);
      const edge = this.objectives?.exits.get(part.id);
      const mover = this.dynamicBodies.get(part.id)?.body;
      if (edge && mover) {
        for (let n = 0; n < mover.numColliders(); n++) {
          mover.collider(n).setCollisionGroups((0xffffffff ^ edgeBits[edge]) >>> 0);
        }
      }

      if (
        part.type === 'rubber_ball' ||
        part.type === 'steel_ball' ||
        part.type === 'mouse' || part.type === 'cat' || part.type === 'fishbowl' ||
        part.type === 'rocket' ||
        part.type === 'balloon'
      ) {
        this.trails.set(part.id, {
          partId: part.id,
          color:
            part.type === 'steel_ball'
              ? 'rgba(71, 85, 105, 0.55)'
              : 'rgba(224, 109, 86, 0.72)',
          points: [{ x: part.x, y: part.y }],
        });
      }
    }

    this.tethers = new Tethers(this.world);
    for (const link of this.links) {
      if (link.type !== 'rope') continue;
      this.tethers.add(link, this.states, id => this.dynamicBodies.get(id)?.body ?? this.seesawBeams.get(id));
    }
    resolveDrives(this.getStates(), this.links, 0);
    if (parts.some(p => p.type === 'rocket' || p.type === 'cat' || p.type === 'mouse')) this.world.updateSceneQueries();

    // Initial laser computation
    const laserRes = computeLasers(this.getStates());
    this.laserSegments = laserRes.segments;
  }

  private sparks: { x: number; y: number }[] = [];

  private computeInitialPowered(part: PartInstance, links: PartLink[]): boolean {
    if (part.props?.initiallyPowered !== undefined) {
      return part.props.initiallyPowered;
    }
    const hasIncomingWire = links.some((l) => l.type === 'wire' && l.toId === part.id);
    if (part.type === 'conveyor') {
      const hasBelt = links.some((l) => l.type === 'belt' && l.toId === part.id);
      if (hasBelt) return false; // driven by motor state
      if (hasIncomingWire) return false;
      return part.props?.selfPowered ?? false;
    }
    if (part.type === 'fan' || part.type === 'magnet' || part.type === 'motor') {
      return !hasIncomingWire;
    }
    if (part.type === 'laser' || part.type === 'candle') {
      return !hasIncomingWire;
    }
    return false;
  }

  private createBoardBoundaries(): void {
    const t = FRAME_THICKNESS / PPM;
    const w = BOARD_WIDTH / PPM;
    const h = BOARD_HEIGHT / PPM;

    const walls: [BoardEdge, number, number, number, number][] = [
      ['top', w / 2, t / 2, w / 2, t / 2],
      ['bottom', w / 2, h - t / 2, w / 2, t / 2],
      ['left', t / 2, h / 2, t / 2, h / 2],
      ['right', w - t / 2, h / 2, t / 2, h / 2],
    ];

    for (const [edge, cx, cy, hx, hy] of walls) {
      const body = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.fixed().setTranslation(cx, cy)
      );
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, hy).setRestitution(0.45).setFriction(0.35)
          .setCollisionGroups((edgeBits[edge] << 16) | 0xffff),
        body
      );
    }
  }

  private createLooseBody(state: RuntimePartState) {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(state.x / PPM, state.y / PPM).setRotation(state.angle)
      .setAngularDamping(1.5).setCcdEnabled(true));
    this.dynamicBodies.set(state.id, { partId: state.id, body, prevVx: 0, prevVy: 0 });
    return body;
  }

  private buildPartBodies(state: RuntimePartState): void {
    const x = state.x / PPM;
    const y = state.y / PPM;
    const dims = getPartDimensions(state.type, state.props);

    switch (state.type) {
      case 'cat':
      case 'mouse': {
        const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y)
          .lockRotations().setCcdEnabled(true));
        const radius = dims.height * 0.3;
        this.world.createCollider(RAPIER.ColliderDesc.roundCuboid(
          (dims.width * 0.4 - radius) / PPM, (dims.height / 2 - radius) / PPM, radius / PPM
        ).setFriction(0.15).setRestitution(0).setDensity(1.2), body);
        this.dynamicBodies.set(state.id, { partId: state.id, body, prevVx: 0, prevVy: 0 });
        break;
      }
      case 'fishbowl': {
        const body = this.createLooseBody(state);
        this.world.createCollider(RAPIER.ColliderDesc.roundCuboid(
          (dims.width / 2 - 10) / PPM, (dims.height / 2 - 10) / PPM, 10 / PPM
        ).setDensity(3.5).setFriction(0.6), body);
        break;
      }
      case 'bulb':
      case 'solar_panel':
      case 'jack_box': {
        const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y));
        this.world.createCollider(RAPIER.ColliderDesc.roundCuboid(
          (dims.width / 2 - 5) / PPM, (dims.height / 2 - 5) / PPM, 5 / PPM
        ).setFriction(0.55).setRestitution(0), body);
        break;
      }
      case 'mouse_hole':
        break; // Recessed into the board.
      case 'brick_wall':
      case 'rocket': {
        const body = state.type === 'rocket'
          ? this.createLooseBody(state)
          : this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setRotation(state.angle));
        this.rocketry.add(state, body);
        break;
      }
      case 'flashlight': {
        const body = this.createLooseBody(state);
        this.world.createCollider(RAPIER.ColliderDesc.cuboid(48 / PPM, 18.5 / PPM)
          .setTranslation(0, 3.5 / PPM).setDensity(2).setFriction(0.65), body);
        // The button travels with the barrel. Only contacts on this collider switch it on.
        const offset = state.flipped ? 20 : -20;
        const button = this.world.createCollider(RAPIER.ColliderDesc.cuboid(11 / PPM, 5 / PPM)
          .setTranslation(offset / PPM, -19 / PPM), body);
        if (!this.links.some(l => l.type === 'wire' && l.toId === state.id)) this.flashButtons.set(state.id, button);
        break;
      }
      case 'rubber_ball': {
        const r = (dims.radius ?? 20) / PPM;
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(x, y)
            .setLinearDamping(0.06)
            .setAngularDamping(0.1)
            .setCcdEnabled(true)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.ball(r)
            .setDensity(1.1)
            .setRestitution(0.84)
            .setFriction(0.32),
          body
        );
        this.dynamicBodies.set(state.id, { partId: state.id, body, prevVx: 0, prevVy: 0 });
        break;
      }

      case 'steel_ball': {
        const r = (dims.radius ?? 28) / PPM;
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(x, y)
            .setLinearDamping(0.025)
            .setAngularDamping(0.06)
            .setCcdEnabled(true)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.ball(r)
            .setDensity(6.5)
            .setRestitution(0.18)
            .setFriction(0.22),
          body
        );
        this.dynamicBodies.set(state.id, { partId: state.id, body, prevVx: 0, prevVy: 0 });
        break;
      }

      case 'domino': {
        const hx = dims.width / 2 / PPM;
        const hy = dims.height / 2 / PPM;
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(x, y)
            .setRotation(state.angle)
            .setLinearDamping(0.05)
            .setAngularDamping(0.15)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(hx, hy)
            .setDensity(1.7)
            .setRestitution(0.08)
            .setFriction(0.55),
          body
        );
        this.dynamicBodies.set(state.id, { partId: state.id, body, prevVx: 0, prevVy: 0 });
        break;
      }

      case 'balloon': {
        const r = (dims.radius ?? 24) / PPM;
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(x, y)
            .setGravityScale(-0.46)
            .setLinearDamping(1.55)
            .setAngularDamping(2.0)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.ball(r)
            .setDensity(2.2)
            .setRestitution(0.5)
            .setFriction(0.15),
          body
        );
        this.dynamicBodies.set(state.id, { partId: state.id, body, prevVx: 0, prevVy: 0 });
        break;
      }

      case 'plank': {
        const hx = dims.width / 2 / PPM;
        const hy = dims.height / 2 / PPM;
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setRotation(state.angle)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(hx, hy).setRestitution(0.25).setFriction(0.35),
          body
        );
        break;
      }

      case 'chute': {
        // Smooth concave 90-degree curved trough (open on inner side)
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setRotation(state.angle)
        );
        const flipSign = state.flipped ? -1 : 1;
        const R = 86 / PPM;
        const lcx = (40 * flipSign) / PPM;
        const lcy = -40 / PPM;
        const segs = 12;
        const thickness = 8 / PPM;

        for (let i = 0; i < segs; i++) {
          const t0 = Math.PI - (i / segs) * (Math.PI / 2);
          const t1 = Math.PI - ((i + 1) / segs) * (Math.PI / 2);
          const x1 = lcx + Math.cos(t0) * R * flipSign;
          const y1 = lcy + Math.sin(t0) * R;
          const x2 = lcx + Math.cos(t1) * R * flipSign;
          const y2 = lcy + Math.sin(t1) * R;
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          const segLen = Math.hypot(x2 - x1, y2 - y1);
          const segAngle = Math.atan2(y2 - y1, x2 - x1);

          this.world.createCollider(
            RAPIER.ColliderDesc.cuboid(segLen / 2 + 0.03, thickness / 2)
              .setTranslation(mx, my)
              .setRotation(segAngle)
              .setRestitution(0.15)
              .setFriction(0.06),
            body
          );
        }
        break;
      }

      case 'seesaw': {
        const pivotY = (state.y - 16) / PPM;
        const baseBody = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, (state.y + 12) / PPM)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(24 / PPM, 14 / PPM).setFriction(0.4),
          baseBody
        );

        const beamBody = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(x, pivotY)
            .setAngularDamping(0.45)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(dims.width / 2 / PPM, 8 / PPM)
            .setDensity(1.3)
            .setRestitution(0.2)
            .setFriction(0.45),
          beamBody
        );

        const jointParams = RAPIER.JointData.revolute(
          { x: 0, y: -28 / PPM },
          { x: 0, y: 0 }
        );
        this.world.createImpulseJoint(jointParams, baseBody, beamBody, true);
        this.seesawBeams.set(state.id, beamBody);
        break;
      }

      case 'trampoline':
      case 'bellows':
      case 'boxing_glove':
        this.mischief.add(state);
        break;

      case 'spring': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setRotation(state.angle)
        );
        // Solid wooden base + spring body
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(32 / PPM, 24 / PPM)
            .setTranslation(0, 6 / PPM)
            .setRestitution(0.5)
            .setFriction(0.3),
          body
        );
        break;
      }

      case 'candle': {
        const body = this.createLooseBody(state);
        this.world.createCollider(RAPIER.ColliderDesc.cuboid(13 / PPM, 26 / PPM), body);
        this.world.createCollider(RAPIER.ColliderDesc.cuboid(20 / PPM, 5 / PPM)
          .setTranslation(0, 25 / PPM).setDensity(6).setFriction(0.7), body);
        break;
      }
      case 'magnifier':
      case 'generator':
      case 'windmill':
      case 'gear':
      case 'pulley':
      case 'gerbil':
      case 'motor': {
        // A guide carries a load around its rim. Older hanging anchors
        // sit behind the play plane so a released load can pass in front.
        if (state.type === 'pulley' && !this.links.some(l => routeIds(l).includes(state.id))) break;
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.ball((dims.radius ?? 34) / PPM)
            .setRestitution(0.2)
            .setFriction(0.4),
          body
        );
        if (state.type === 'gerbil') this.wheels.set(state.id, body);
        break;
      }

      case 'conveyor': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setRotation(state.angle)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(dims.width / 2 / PPM, 15 / PPM)
            .setRestitution(0.12)
            .setFriction(0.45),
          body
        );
        break;
      }

      case 'bucket': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y).setAngularDamping(4)
            .setLinearDamping(0.65).setCcdEnabled(true)
        );
        // Model the open pail, leaving the handle in the plane behind the balls.
        const wall = (x: number, y: number, w: number, h: number) => {
          this.world.createCollider(RAPIER.ColliderDesc.cuboid(w / PPM, h / PPM)
            .setTranslation(x / PPM, y / PPM).setDensity(8).setRestitution(0.08).setFriction(0.54), body);
        };
        wall(0, 29, 37, 4);
        for (const sign of [-1, 1]) wall(sign * 34, 4, 4, 22);
        this.dynamicBodies.set(state.id, { partId: state.id, body, prevVx: 0, prevVy: 0 });
        break;
      }

      case 'fan': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setRotation(state.angle)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(24 / PPM, 32 / PPM).setRestitution(0.2),
          body
        );
        break;
      }

      case 'magnet': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setRotation(state.angle)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(26 / PPM, 28 / PPM).setRestitution(0.25),
          body
        );
        break;
      }

      case 'switch': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y)
        );
        // Solid base lower half so balls sit cleanly on it
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(30 / PPM, 10 / PPM)
            .setTranslation(0, 6 / PPM)
            .setRestitution(0.2)
            .setFriction(0.4),
          body
        );
        this.punchTargets.set(state.id, body);
        break;
      }

      case 'trapdoor': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(dims.width / 2 / PPM, 8 / PPM)
            .setRestitution(0.15)
            .setFriction(0.35),
          body
        );
        this.trapdoorBodies.set(state.id, body);
        break;
      }

      case 'laser': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setRotation(state.angle)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(32 / PPM, 16 / PPM).setRestitution(0.2),
          body
        );
        break;
      }

      case 'mirror': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y).setRotation(state.angle)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(dims.width / 2 / PPM, 7 / PPM).setRestitution(0.4),
          body
        );
        break;
      }

      case 'sensor': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.ball((dims.radius ?? 22) / PPM).setRestitution(0.25),
          body
        );
        break;
      }

      case 'basket': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y)
        );
        const bw = dims.width / 2 / PPM;
        const bh = dims.height / 2 / PPM;
        const wallT = 6 / PPM;
        // Bottom
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(bw, wallT)
            .setTranslation(0, bh - wallT)
            .setRestitution(0.15)
            .setFriction(0.6),
          body
        );
        // Left rim
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(wallT, bh)
            .setTranslation(-bw + wallT, 0)
            .setRestitution(0.25)
            .setFriction(0.35),
          body
        );
        // Right rim
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(wallT, bh)
            .setTranslation(bw - wallT, 0)
            .setRestitution(0.25)
            .setFriction(0.35),
          body
        );
        break;
      }

      case 'bell': {
        const body = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(x, y)
        );
        this.world.createCollider(
          RAPIER.ColliderDesc.ball(22 / PPM).setRestitution(0.5),
          body
        );
        this.punchTargets.set(state.id, body);
        break;
      }

      case 'scissors': {
        const handles = [-1, 1].map(side => {
          const pos = handlePosition(state, side);
          const handle = this.world.createRigidBody(
            RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x / PPM, pos.y / PPM)
          );
          this.world.createCollider(RAPIER.ColliderDesc.ball(12 / PPM).setRestitution(0.1), handle);
          return handle;
        });
        this.handles.set(state.id, handles);
        break;
      }

      case 'pin':
      case 'eye_hook':
        // Non-solid interactive/visual parts
        break;
    }
  }

  private emitSound(ev: SimSoundEvent, cooldownKey?: string, cooldownSteps = 8): void {
    if (cooldownKey) {
      const last = this.soundCooldowns.get(cooldownKey) ?? -999;
      if (this.stepCount - last < cooldownSteps) return;
      this.soundCooldowns.set(cooldownKey, this.stepCount);
    }
    this.soundQueue.push(ev);
  }

  public step(dt = 1 / 60): void {
    this.stepCount++;

    // 1. Update active signals (motors -> conveyors, wires, ropes)
    this.updateLogicAndPower(dt);

    // 2. Apply forces: fans, magnets, conveyors, springs, seesaw angle soft limits
    this.applyForcesAndMechanics(dt);

    // 3. Step Rapier2D world
    this.tethers.constrain(dt);
    this.world.timestep = dt;
    this.world.step();
    for (const [id, button] of this.flashButtons) {
      const lamp = this.states.get(id)!;
      if (lamp.powered) continue;
      this.world.contactPairsWith(button, other => {
        this.world.contactPair(button, other, contact => {
          if (contact.numSolverContacts()) lamp.powered = true;
        });
      });
      if (lamp.powered) this.emitSound({ type: 'switch_click' });
    }
    for (const [id, body] of this.wheels) {
      const wheel = this.states.get(id)!;
      if (wheel.powered) continue;
      let hit = this.mischief.punched.has(body.handle);
      for (const [source, entry] of this.dynamicBodies) {
        if (hit) break;
        if (this.states.get(source)?.type !== 'balloon') hit = struck(this.world, body, entry.body, entry);
      }
      if (hit) {
        wheel.powered = true;
        this.emitSound({ type: 'switch_click' });
      }
    }

    this.mischief.bounce(dt, this.dynamicBodies, this.states);

    // 4. Sync dynamic body positions & detect impact sounds
    for (const [id, entry] of this.dynamicBodies) {
      const state = this.states.get(id);
      if (!state || state.popped) continue;
      if (state.spent) {
        this.dynamicBodies.delete(id);
        continue;
      }
      const t = entry.body.translation();
      const v = entry.body.linvel();
      state.x = t.x * PPM;
      state.y = t.y * PPM;
      state.angle = entry.body.rotation();
      const edge = this.objectives?.exits.get(id);
      if (edge && beyondEdge(state, edge)) {
        state.exited = edge;
        if (state.type === 'rocket' && state.powered) state.burstAge = 0;
        state.powered = false;
        entry.body.setEnabled(false);
        this.dynamicBodies.delete(id);
      }

      // Detect impact via sudden velocity delta
      const dv = Math.hypot(v.x - entry.prevVx, v.y - entry.prevVy);
      if (dv > 2.4 && this.stepCount > 4) {
        const intensity = Math.min(1, (dv - 2.0) / 10);
        if (state.type === 'steel_ball') {
          this.emitSound({ type: 'steel_hit', intensity }, `steel_${id}`, 10);
        } else if (state.type === 'rubber_ball') {
          this.emitSound({ type: 'rubber_bounce', intensity }, `rubber_${id}`, 8);
        } else if (state.type === 'domino') {
          this.emitSound({ type: 'domino_tap', intensity }, `domino_${id}`, 9);
        }
      }
      entry.prevVx = v.x;
      entry.prevVy = v.y;

      // Record ghost trail every 3 ticks
      if (this.stepCount % 3 === 0) {
        const trail = this.trails.get(id);
        if (trail) {
          const last = trail.points[trail.points.length - 1];
          if (!last || Math.hypot(state.x - last.x, state.y - last.y) > 5) {
            trail.points.push({ x: state.x, y: state.y });
            if (trail.points.length > 260) trail.points.shift();
          }
        }
      }
    }

    // Sync seesaw beams
    for (const [id, beam] of this.seesawBeams) {
      const state = this.states.get(id);
      if (!state) continue;
      const rot = beam.rotation();
      const maxAngle = 0.52;
      if (rot > maxAngle) {
        beam.setRotation(maxAngle, true);
        if (beam.angvel() > 0) beam.setAngvel(-beam.angvel() * 0.2, true);
      } else if (rot < -maxAngle) {
        beam.setRotation(-maxAngle, true);
        if (beam.angvel() < 0) beam.setAngvel(-beam.angvel() * 0.2, true);
      }
      state.beamAngle = beam.rotation();
    }

    // 5. Evaluate triggers: pins/balloons, switches, buckets, lasers, goals
    this.tethers.step(dt);
    this.evaluateTriggersAndGoals(dt);
    if (this.objectives && !this.won && !this.objectives.failure) {
      const finish = this.objectives.step(this.states, dt);
      if (finish) this.win(finish);
    }
  }

  public getRopes() {
    return this.tethers.views;
  }

  private handlesPressed(targets: RAPIER.RigidBody[]): boolean {
    if (targets.some(t => this.mischief.punched.has(t.handle))) return true;
    for (const [id, { body }] of this.dynamicBodies) {
      const part = this.states.get(id)!;
      if (part.type !== 'rubber_ball' && part.type !== 'steel_ball' && part.type !== 'balloon') continue;
      if (targets.some(t => struck(this.world, t, body))) return true;
    }
    return false;
  }

  private updateLogicAndPower(dt: number): void {
    this.mischief.advance(dt, this.dynamicBodies.values());
    // Cut before resolving pull signals, independent of the order of the parts.
    for (const [id, handles] of this.handles) {
      const blades = this.states.get(id)!;
      if (blades.triggered) continue;
      // Latch the first push so even a brief bounce completes the stroke.
      if (!blades.animProgress && !this.handlesPressed(handles)) continue;
      blades.animProgress = Math.min(1, (blades.animProgress ?? 0) + dt / 0.12);
      handles.forEach((handle, i) => {
        const pos = handlePosition(blades, i === 0 ? -1 : 1);
        handle.setNextKinematicTranslation({ x: pos.x / PPM, y: pos.y / PPM });
      });
      if (blades.animProgress >= 1) {
        blades.triggered = true;
        this.tethers.cut(blades);
        this.emitSound({ type: 'snip' });
      }
    }

    // Check incoming wire/rope signals for every target
    for (const state of this.states.values()) {
      // Short-lived effects follow the same fixed steps as their sources.
      if (state.burstAge !== undefined) {
        state.burstAge += dt;
        if (state.burstAge >= 1) {
          state.burstAge = undefined;
          state.wickSmoke = undefined;
        }
      }

      const incomingWires = this.links.filter(
        (l) => l.type === 'wire' && l.toId === state.id
      );
      const incomingRopes = this.links.filter(
        (l) => l.type === 'rope' && l.toId === state.id
      );

      let wireSignal = false;
      for (const link of incomingWires) {
        const src = this.states.get(link.fromId);
        if (src?.triggered) wireSignal = true;
      }

      let ropeSignal = false;
      let pull = 0;
      for (const link of incomingRopes) {
        if (this.tethers.views.get(link.id)?.tail) continue;
        const src = this.states.get(link.fromId);
        if (src?.triggered && (src.animProgress ?? 0) > 0) {
          ropeSignal = true;
          pull = Math.max(pull, src.animProgress ?? 0);
        }
      }

      const activeTrigger = wireSignal || ropeSignal;

      if (state.type === 'motor' || state.type === 'fan' || state.type === 'magnet' || state.type === 'laser' || state.type === 'flashlight') {
        if (incomingWires.length > 0) {
          const baseOn = state.props?.initiallyPowered ?? false;
          state.powered = activeTrigger ? !baseOn : baseOn;
        }
      }

      if (state.type === 'conveyor' && incomingWires.length) {
        const baseOn = state.props?.initiallyPowered ?? false;
        state.powered = activeTrigger ? !baseOn : baseOn;
      }

      if (state.type === 'trapdoor') {
        if (!activeTrigger && incomingRopes.some(l => this.tethers.views.get(l.id)?.tail)) {
          state.triggered = false;
        }
        if (activeTrigger && !state.triggered) {
          state.triggered = true;
          this.emitSound({ type: 'trapdoor_open' }, `trap_${state.id}`, 30);
          // Wake up all dynamic bodies so balls resting on the trapdoor drop immediately
          for (const entry of this.dynamicBodies.values()) {
            entry.body.wakeUp();
          }
        }
        const target = state.triggered ? 1 : 0;
        const prev = state.animProgress ?? 0;
        const next = prev + (target - prev) * Math.min(1, dt * 11);
        const swing = pull * pull * (3 - 2 * pull);
        state.animProgress = ropeSignal && !wireSignal
          ? Math.max(prev, swing)
          : Math.abs(target - next) < 0.005 ? target : next;

        const body = this.trapdoorBodies.get(state.id);
        if (body) {
          const { center, angle } = trapdoorPose(state);
          body.setNextKinematicTranslation({ x: center.x / PPM, y: center.y / PPM });
          body.setNextKinematicRotation(angle);
        }
      }

      if (state.type === 'bulb' && pull >= 0.5 && !state.powered) {
        state.powered = state.triggered = true;
        this.emitSound({ type: 'switch_click' });
      }

      if (state.type === 'bell' && wireSignal && !state.goalTriggered && acceptsWire(state)) {
        this.markGoal(state);
      }

      if (state.type === 'candle' && incomingWires.length) {
        if (wireSignal && !state.triggered) state.powered = true;
        state.triggered = wireSignal;
      }

      // Decay spring compression anim
      if (state.type === 'spring') {
        if ((state.animProgress ?? 0) > 0) {
          state.animProgress = Math.max(0, (state.animProgress ?? 0) - dt * 3.4);
        }
        const cd = this.springCooldowns.get(state.id) ?? 0;
        if (cd > 0) this.springCooldowns.set(state.id, cd - dt);
      }
    }
    const parts = this.getStates();
    resolveDrives(parts, this.links, dt);
    for (const p of parts) {
      if (p.type === 'jack_box' && windJack(p, dt, this.dynamicBodies, this.states)) {
        this.emitSound({ type: 'spring_boing' });
      }
      if (p.type === 'mouse' || p.type === 'cat') {
        const entry = this.dynamicBodies.get(p.id);
        if (entry) walk(this.world, p, entry.body, parts, dt);
      }
    }
    const heat = parts.some(p => p.type === 'magnifier') ? computeLasers(parts).heat : [];
    this.sparks = advanceFire(parts, dt, heat);
    this.rocketry.advance(dt, this.sparks, this.mischief.punched);
    for (const spark of this.sparks) this.tethers.cut(spark);
  }

  private applyForcesAndMechanics(dt: number): void {
    for (const state of this.states.values()) {
      // FAN AIRFLOW
      if ((state.type === 'fan' || state.type === 'bellows') && state.powered) {
        const dirSign = state.flipped ? -1 : 1;
        const fx = Math.cos(state.angle) * dirSign;
        const fy = Math.sin(state.angle) * dirSign;
        for (const [dynId, entry] of this.dynamicBodies) {
          const dState = this.states.get(dynId);
          if (!dState || dState.popped || !entry.body.isDynamic()) continue;
          if (dState.type === 'steel_ball' || (state.type === 'bellows' && (dState.type === 'bucket' || dState.type === 'fishbowl'))) continue;

          const falloff = airflow(state, dState);
          if (!falloff) continue;
          const mult = state.type === 'bellows'
            ? entry.body.mass() * 52
            : dState.type === 'balloon' ? 80.67 : dState.type === 'rubber_ball' ? 13.5 : 5.0;
          entry.body.applyImpulse(
            { x: fx * mult * falloff * dt, y: fy * mult * falloff * dt },
            true
          );
        }
      }

      // MAGNET PULL (affects steel_ball ONLY)
      if (state.type === 'magnet' && state.powered) {
        const range = 290;
        const strength = state.props?.power ?? 1.0;
        for (const [dynId, entry] of this.dynamicBodies) {
          const dState = this.states.get(dynId);
          if (!dState || dState.type !== 'steel_ball') continue;
          const dx = state.x - dState.x;
          const dy = state.y - dState.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 18 || dist > range) continue;
          const pull = (1 - dist / range) * 165 * strength;
          entry.body.applyImpulse(
            { x: (dx / dist) * pull * dt, y: (dy / dist) * pull * dt },
            true
          );
        }
      }

      // CONVEYOR BELT SURFACE MOTION
      if (state.type === 'conveyor' && state.powered) {
        const dims = getPartDimensions(state.type, state.props);
        const dirSign = state.flipped ? -1 : 1;
        const cos = Math.cos(state.angle);
        const sin = Math.sin(state.angle);
        const targetSpeed = (state.props?.power ?? 4.4) * dirSign;

        for (const [dynId, entry] of this.dynamicBodies) {
          const dState = this.states.get(dynId);
          if (!dState || dState.popped || dState.type === 'balloon' || !entry.body.isDynamic()) continue;

          // Local coordinates relative to conveyor
          const rx = dState.x - state.x;
          const ry = dState.y - state.y;
          const lx = rx * cos + ry * sin;
          const ly = -rx * sin + ry * cos;
          const halfH = projectedHalfHeight(dState, state.angle);

          if (Math.abs(lx) <= dims.width / 2 + 12 && ly <= 4 && ly >= -(18 + halfH + 8)) {
            const vel = entry.body.linvel();
            const vAlong = vel.x * cos + vel.y * sin;
            const vNormal = -vel.x * sin + vel.y * cos;
            const blended = vAlong + (targetSpeed - vAlong) * Math.min(1, dt * 10);
            entry.body.setLinvel(
              {
                x: blended * cos - vNormal * sin,
                y: blended * sin + vNormal * cos,
              },
              true
            );
          }
        }
      }

      // SPRING PAD LAUNCH
      if (state.type === 'spring') {
        const cd = this.springCooldowns.get(state.id) ?? 0;
        if (cd > 0) continue;

        const cos = Math.cos(state.angle);
        const sin = Math.sin(state.angle);
        // Up normal of spring pad
        const ux = sin;
        const uy = -cos;
        const power = state.props?.power ?? 1.0;

        for (const [dynId, entry] of this.dynamicBodies) {
          const dState = this.states.get(dynId);
          if (!dState || dState.popped || dState.type === 'balloon' || !entry.body.isDynamic()) continue;

          const rx = dState.x - state.x;
          const ry = dState.y - state.y;
          const lx = rx * cos + ry * sin;
          const ly = -rx * sin + ry * cos;
          const r = projectedHalfHeight(dState, state.angle);

          if (Math.abs(lx) <= 36 + r * 0.4 && ly <= 10 && ly >= -(30 + r)) {
            const vel = entry.body.linvel();
            // Launch along spring up normal, keeping tangential velocity
            const launchSpeed = (dState.type === 'steel_ball' ? 7.4 : 11.4) * power;
            const vTan = vel.x * cos + vel.y * sin;
            entry.body.setLinvel(
              {
                x: vTan * cos * 0.85 + ux * launchSpeed,
                y: vTan * sin * 0.85 + uy * launchSpeed,
              },
              true
            );
            state.animProgress = 1;
            this.springCooldowns.set(state.id, 0.25);
            this.emitSound({ type: 'spring_boing' }, `spring_${state.id}`, 12);
            break;
          }
        }
      }
    }
  }

  private evaluateTriggersAndGoals(dt: number): void {
    for (const hole of this.states.values()) {
      if (hole.type !== 'mouse_hole' || hole.triggered) continue;
      for (const [id, entry] of this.dynamicBodies) {
        const mouse = this.states.get(id)!;
        if (mouse.type !== 'mouse' || !enterHole(hole, mouse)) continue;
        mouse.sheltered = true;
        entry.body.setEnabled(false);
        this.dynamicBodies.delete(id);
        hole.triggered = true;
        this.emitSound({ type: 'switch_click' });
        this.markGoal(hole);
        break;
      }
    }
    // 1. Laser raycast
    const { segments, litSensorIds } = computeLasers(this.getStates());
    this.laserSegments = segments;

    for (const state of this.states.values()) {
      if (state.type === 'sensor') {
        const lit = litSensorIds.has(state.id);
        if (lit && !state.triggered) {
          this.emitSound({ type: 'laser_sensor' }, `sensor_${state.id}`, 25);
        }
        state.triggered = lit;
        state.animProgress = lit ? 1 : 0;
        if (lit && state.props?.isGoal && !state.goalTriggered) {
          this.markGoal(state);
        }
      }
    }

    // A sharp tip punctures independently of a push on a finger loop.
    for (const [id, entry] of this.dynamicBodies) {
      const balloon = this.states.get(id)!;
      if (balloon.type !== 'balloon') continue;
      const near = (p: { x: number; y: number }, r: number) => Math.hypot(balloon.x - p.x, balloon.y - p.y) <= r;
      const burning = this.sparks.some(s => near(s, 29));
      for (const hazard of this.states.values()) {
        const pin = hazard.type === 'pin' && near(hazard, 38);
        const tooth = hazard.type === 'gear' && hazard.powered && near(hazard, 66);
        const tip = hazard.type === 'scissors' && [-1, 1].some(side => near(bladeTip(hazard, side), 25));
        if (!pin && !tooth && !tip && !burning) continue;
        balloon.popped = balloon.triggered = true;
        balloon.burstAge = 0;
        this.tethers.pop(balloon);
        this.world.removeRigidBody(entry.body);
        this.dynamicBodies.delete(id);
        this.emitSound({ type: 'balloon_pop', x: balloon.x, y: balloon.y });
        if (pin) {
          hazard.triggered = true;
          if (hazard.props?.isGoal) this.markGoal(hazard);
        }
        break;
      }
    }

    // 3. Pressure Switches
    for (const sw of this.states.values()) {
      if (sw.type !== 'switch') continue;
      let pressed = this.mischief.punched.has(this.punchTargets.get(sw.id)!.handle);
      for (const [dynId, entry] of this.dynamicBodies) {
        const dState = this.states.get(dynId);
        if (!dState || dState.popped || dState.type === 'balloon' || !entry.body.isDynamic()) continue;
        const r = projectedHalfHeight(dState);
        if (
          Math.abs(dState.x - sw.x) <= 30 + r * 0.5 &&
          dState.y + r >= sw.y - 20 &&
          dState.y - r <= sw.y + 10
        ) {
          pressed = true;
          break;
        }
      }
      if (pressed && !sw.triggered) {
        sw.triggered = true;
        sw.animProgress = 1;
        this.emitSound({ type: 'switch_click' }, `sw_${sw.id}`, 20);
      }
    }

    // 4. Counterweight Buckets & Pulleys
    for (const bucket of this.states.values()) {
      if (bucket.type !== 'bucket' || bucket.triggered) continue;
      for (const [dynId, entry] of this.dynamicBodies) {
        const dState = this.states.get(dynId);
        if (!dState || dState.popped || dState.type === 'balloon' || dState.type === 'bucket' || !entry.body.isDynamic()) continue;
        const local = worldToLocal(dState.x, dState.y, bucket);
        if (Math.abs(local.x) <= 31 && local.y >= -19 && local.y <= 25) {
          bucket.triggered = true;
          this.emitSound({ type: 'bucket_drop' }, `bkt_${bucket.id}`, 30);
          break;
        }
      }
    }

    // 5. Update all catches before checking simultaneous goals.
    const paired: RuntimePartState[] = [];
    for (const basket of this.states.values()) {
      if (basket.type !== 'basket') continue;
      const accept = basket.props?.acceptBall ?? 'any';
      let hasBall = false;
      for (const [dynId] of this.dynamicBodies) {
        const dState = this.states.get(dynId);
        if (!dState || dState.popped) continue;
        if (dState.type !== 'rubber_ball' && dState.type !== 'steel_ball') continue;
        if (accept !== 'any' && dState.type !== accept) continue;

        if (
          Math.abs(dState.x - basket.x) <= 44 &&
          dState.y >= basket.y - 32 &&
          dState.y <= basket.y + 34
        ) {
          hasBall = true;
          break;
        }
      }
      if (hasBall) {
        const dwell = (this.basketDwell.get(basket.id) ?? 0) + dt;
        this.basketDwell.set(basket.id, dwell);
        if (!basket.props?.paired && dwell >= 0.08 && !basket.goalTriggered) {
          this.markGoal(basket);
        }
      } else {
        this.basketDwell.set(basket.id, 0);
      }
      if (basket.props?.paired || this.objectives) {
        basket.goalTriggered = (this.basketDwell.get(basket.id) ?? 0) >= 0.08;
        if (basket.props?.paired) paired.push(basket);
      }
    }
    if (!this.won && paired.length >= 2 && paired.every(b => b.goalTriggered)) {
      this.markGoal(paired[0]);
    }

    // Test the sliding pin after the physics step so a cut can't ring a bell.
    for (const link of this.links) {
      if (link.type !== 'rope' || this.tethers.views.get(link.id)?.tail) continue;
      const bell = this.states.get(link.toId);
      if (bell?.type !== 'bell' || bell.goalTriggered || isStrikeOnlyBell(bell)) continue;
      const source = this.states.get(link.fromId);
      if (source?.type === 'bucket' && (source.animProgress ?? 0) >= 0.5) this.markGoal(bell);
    }

    // 6. Brass Bell Goal (contact strike)
    for (const bell of this.states.values()) {
      if (bell.type !== 'bell' || bell.goalTriggered || bell.props?.requiresPull) continue;
      const accept = bell.props?.acceptBall ?? 'any';
      const target = this.punchTargets.get(bell.id)!;
      if (accept === 'any' && this.mischief.punched.has(target.handle)) {
        this.markGoal(bell);
        continue;
      }
      for (const [dynId, entry] of this.dynamicBodies) {
        const dState = this.states.get(dynId);
        if (!dState || dState.popped || !entry.body.isDynamic()) continue;
        if (accept !== 'any' && dState.type !== accept) continue;
        // Keep the rim allowance for balls. A guessed radius on a box can
        // ring the bell as it falls past, especially for a sideways rocket.
        const { radius } = getPartDimensions(dState.type, dState.props);
        const hit = radius === undefined
          ? struck(this.world, target, entry.body)
          : Math.hypot(dState.x - bell.x, dState.y - bell.y) <= 26 + radius + 4;
        if (hit) {
          this.markGoal(bell);
          break;
        }
      }
    }
  }

  private markGoal(goalState: RuntimePartState): void {
    if (goalState.type === 'bell') goalState.burstAge = 0;
    goalState.goalTriggered = true;
    goalState.animProgress = 1;
    if (!this.objectives) this.win(goalState);
  }

  private win(goalState: RuntimePartState): void {
    if (!this.won) {
      this.won = true;
      this.winTime = this.stepCount / 60;
      this.winPos = {
        x: Math.max(FRAME_THICKNESS, Math.min(BOARD_WIDTH - FRAME_THICKNESS, goalState.x)),
        y: Math.max(FRAME_THICKNESS, Math.min(BOARD_HEIGHT - FRAME_THICKNESS, goalState.y)),
      };
      this.emitSound({ type: 'goal_win', ...this.winPos });
    }
  }

  public getStates(): RuntimePartState[] {
    return this.orderedIds.map((id) => this.states.get(id)!);
  }

  public getLaserSegments(): LaserSegment[] {
    return this.laserSegments;
  }

  public getGhostTrails(): GhostTrail[] {
    return Array.from(this.trails.values()).filter((t) => t.points.length > 2);
  }

  public drainSounds(): SimSoundEvent[] {
    const out = this.soundQueue;
    this.soundQueue = [];
    return out;
  }

  public isWon(): boolean {
    return this.won;
  }

  public getWinTime(): number {
    return this.winTime;
  }

  public getWinPos(): { x: number; y: number } | null {
    return this.winPos;
  }

  public getElapsedSeconds(): number {
    return this.stepCount / 60;
  }

  public destroy(): void {
    this.world.free();
  }
}

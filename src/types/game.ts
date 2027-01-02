import type { RegisteredPartType } from '../parts/registry';

export type PartCategory = 'movers' | 'structure' | 'drive' | 'ropes' | 'light' | 'forces' | 'goals';

export type PartType =
  | RegisteredPartType
  | 'rubber_ball'
  | 'steel_ball'
  | 'domino'
  | 'balloon'
  | 'mouse'
  | 'cat'
  | 'fishbowl'
  | 'mouse_hole'
  | 'jack_box'
  | 'bulb'
  | 'solar_panel'
  | 'pin'
  | 'chute'
  | 'seesaw'
  | 'spring'
  | 'trampoline'
  | 'bellows'
  | 'boxing_glove'
  | 'windmill'
  | 'gear'
  | 'scissors'
  | 'generator'
  | 'candle'
  | 'fuse'
  | 'flashlight'
  | 'magnifier'
  | 'rocket'
  | 'brick_wall'
  | 'motor'
  | 'gerbil'
  | 'conveyor'
  | 'eye_hook'
  | 'pulley'
  | 'bucket'
  | 'fan'
  | 'magnet'
  | 'switch'
  | 'trapdoor'
  | 'laser'
  | 'sensor'
  | 'basket';

export const LINK_TYPES = ['rope', 'power', 'belt', 'wire'] as const;
export type LinkType = typeof LINK_TYPES[number];

export interface PartProps {
  width?: number;
  powered?: boolean;
  requiresPower?: boolean;
  selfPowered?: boolean;
  /** Default on/off when wire signal is absent */
  initiallyPowered?: boolean;
  /** For basket/bell/sensor: whether triggering this completes the level */
  isGoal?: boolean;
  /** For a basket or contact with a bell: restrict to a specific material */
  acceptBall?: 'any' | 'rubber_ball' | 'steel_ball' | 'balloon';
  /** This bell can only ring when its pin is pulled. */
  requiresPull?: boolean;
  /** Both marked baskets must hold their matching balls together. */
  paired?: boolean;
  /** Strength tuning */
  power?: number;
  /** Rope rest length or travel for bucket */
  ropeDrop?: number;
}

export interface PartInstance {
  id: string;
  type: PartType;
  x: number;
  y: number;
  /** Radians */
  angle: number;
  flipped: boolean;
  /** Fixed while building. In Sandbox this also puts the piece on the puzzle's starting board. */
  locked: boolean;
  props?: PartProps;
}

export interface PartLink {
  id: string;
  type: LinkType;
  fromId: string;
  toId: string;
  /** Single pulley guide in older builds */
  viaId?: string;
  /** Ordered guides. Older saves have a single viaId. */
  viaIds?: string[];
  fromSide?: -1 | 1;
  toSide?: -1 | 1;
}

export interface InventoryItem {
  type: PartType;
  count: number;
  props?: PartProps;
}

// Connections go in the tray but have no physics body of their own.
export type TrayType = PartType | LinkType;
export function isLinkType(type: unknown): type is LinkType {
  return LINK_TYPES.some(kind => kind === type);
}
export interface TrayItem {
  type: TrayType;
  count?: number;
  props?: PartProps;
}

export type BoardEdge = 'top' | 'right' | 'bottom' | 'left';

/** A route follows one mover through distinct pieces in order. */
export type RouteStep = 'plank' | 'chute' | 'spring' | 'boxing_glove' | 'gerbil' | 'swing' | 'conveyor';

/** Every condition must hold on the same tick. Ordinary targets are fixed puzzle IDs. */
export type Objective = {
  label: string;
  /** Seconds the entire group must stay satisfied without interruption. */
  holdFor?: number;
} & (
  | { kind: 'lit' | 'out' | 'popped' | 'intact' | 'launched' | 'released' | 'broken' | 'powered' | 'triggered' | 'filled' | 'rung'; targets: string[] }
  | { kind: 'exit'; edge: BoardEdge; targets: string[] }
  | { kind: 'route'; mover: PartType; targets: RouteStep[] }
  | { kind: 'drive'; driver: PartType; targets: PartType[] }
);

export interface LevelDefinition {
  /** Persistent completion key. Display order may change. */
  id: number;
  slug: string;
  act: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 'bonus' | 'custom';
  title: string;
  /** Simulation seconds before auto reset, based on the reference run. */
  autoResetAfter: number;
  hints: string[];
  /** Describe the win conditions here. */
  goalDescription: string;
  /** Replaces automatic bell, basket, sensor and pin wins when specified. */
  objectives?: Objective[];
  /** Icon type shown on level select tile */
  icon: PartType;
  /** Custom campaign tile illustration shipped in public/levels/<slug>.webp */
  picture?: boolean;
  /** Optional rider shown with a machine on its campaign tile. */
  iconLoad?: 'mouse' | 'steel_ball' | 'rubber_ball';
  parts: PartInstance[];
  links: PartLink[];
  inventory: InventoryItem[];
  /** Connections supplied to the player, excluding preinstalled lines. */
  linkInventory?: Partial<Record<LinkType, number>>;
  /** Exposed signal pins and jacks, by fixed part ID or tray type. Installed wires already have fittings. */
  signalPorts?: { fixed: string[]; inventory?: PartType[] };
  /** Reference solution used by automated tests (never shown unless user requests) */
  solutionParts?: PartInstance[];
  solutionLinks?: PartLink[];
}

export interface Point {
  x: number;
  y: number;
}

export interface GhostTrail {
  partId: string;
  type: PartType;
  points: Point[];
}

export interface LaserSegment {
  source: 'laser' | 'flashlight' | 'bulb';
  startsBeam: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hitReflect: boolean;
  hitSensor: boolean;
  preview?: boolean;
  /** Center of the glass this segment leaves, even for an off-axis hit. */
  lens?: Point;
  focused?: boolean;
}

export interface RuntimePartState {
  id: string;
  type: PartType;
  x: number;
  y: number;
  angle: number;
  flipped: boolean;
  locked: boolean;
  props?: PartProps;
  /** Dynamic visuals */
  supplied?: boolean;
  awaitingSignal?: boolean;
  /** One of the lines attached to this part has been cut. */
  released?: boolean;
  /** A mouse inside a hole no longer collides, blocks light or attracts cats. */
  sheltered?: boolean;
  popped?: boolean;
  broken?: boolean;
  exited?: BoardEdge;
  /** A spent rocket leaves a brief smoke burst at its last position. */
  spent?: boolean;
  /** Simulation seconds since a burst, chime or flame going out. */
  burstAge?: number;
  /** Wick position and gust direction at the instant a candle went out. */
  wickSmoke?: Point & { angle: number };
  tethered?: boolean;
  powered?: boolean;
  triggered?: boolean;
  /** 0..1 spring compression / switch press / trapdoor open / bucket pull / bell ring glow */
  animProgress?: number;
  /** Continuous rotation angle for gears, rollers, fan blades, pulleys */
  spinAngle?: number;
  /** Bellows stroke or remaining jack-in-the-box extension. */
  puffProgress?: number;
  /** Extra dynamic angle for seesaw beam */
  beamAngle?: number;
  /** Counterweight line at rest. Its winding stays fixed as the pail swings. */
  ropeLength?: number;
  winding?: 1 | -1;
  /** Goal triggered timestamp */
  goalTriggered?: boolean;
}

export type SimSoundEvent =
  | { type: 'steel_hit'; intensity: number }
  | { type: 'rubber_bounce'; intensity: number }
  | { type: 'domino_tap'; intensity: number }
  | { type: 'spring_boing' }
  | { type: 'balloon_pop'; x: number; y: number }
  | { type: 'snip' }
  | { type: 'puff' }
  | { type: 'punch' }
  | { type: 'launch' | 'crumble' }
  | { type: 'rebound'; speed: number }
  | { type: 'switch_click' }
  | { type: 'trapdoor_open' }
  | { type: 'laser_sensor' }
  | { type: 'bucket_drop' }
  | { type: 'goal_win'; x: number; y: number };

export interface PartSpec<Kind extends string = PartType> {
  type: Kind;
  name: string;
  width: number;
  height: number;
  shape: 'circle' | 'box';
  radius?: number;
  rotatable: boolean;
  flippable: boolean;
  /** Fine rotation step in degrees */
  snapDegrees: number;
  /** Can emit wire trigger */
  wireSource?: boolean;
  /** Can receive wire trigger */
  wireTarget?: boolean;
  /** Can drive belt */
  beltSource?: boolean;
  /** Can be driven by belt */
  beltTarget?: boolean;
  /** Can connect to pulley rope */
  ropeNode?: boolean;
  description: string;
  signalTip?: string;
}

export const BOARD_WIDTH = 1280;
export const BOARD_HEIGHT = 720;
export const FRAME_THICKNESS = 24;
export const PLACEMENT_STEP = 20;
export const PEG_SPACING = 26.4;
export const PPM = 60; // Pixels per meter for Rapier2D

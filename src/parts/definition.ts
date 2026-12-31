import type { Sprite } from '../renderer/lighting';
import type { LinkType, PartCategory, PartSpec, PartType, Point, RuntimePartState } from '../types/game';
import type { ColliderGeometry } from './collider';

type Dimensions = Pick<PartSpec, 'width' | 'height' | 'radius'>;
type Pen = CanvasRenderingContext2D;

export interface PartContact {
  mover: RuntimePartState;
  touches: () => boolean;
  overlapsSensor: () => boolean;
}

export interface PartTickContext {
  punched: boolean;
  contacts: Iterable<PartContact>;
  markGoal: () => void;
}

export interface PartModule<Kind extends string = PartType> {
  spec: PartSpec<Kind>;
  category: PartCategory;
  trayIndex?: number;
  collider: (size: Dimensions) => ColliderGeometry;
  restitution: number;
  friction?: number;
  sensor?: (solid: ColliderGeometry) => ColliderGeometry | undefined;
  punchTarget?: boolean;
  adjustableLength?: boolean;
  ports?: Partial<Record<LinkType, (part: RuntimePartState) => Point>>;
  reflectiveSurface?: (solid: ColliderGeometry) => [Point, Point] | undefined;
  afterStep?: (part: RuntimePartState, context: PartTickContext) => void;
  onWire?: (part: RuntimePartState, markGoal: () => void) => void;
  onPull?: (part: RuntimePartState, progress: number, markGoal: () => void) => void;
  onGoal?: (part: RuntimePartState) => void;
  draw: (args: {
    ctx: Pen;
    part: RuntimePartState;
    size: Dimensions;
    details: boolean;
    sprite: (image: Sprite, x: number, y: number, width: number, height: number, depth?: number) => void;
  }) => void;
  drawMounts?: (size: Dimensions, tools: {
    peg: (x: number, y: number, offset?: number, finish?: 'steel' | 'wood' | 'brass') => void;
    pair: (width: number, underside: number) => void;
  }) => void;
  drawTrayIcon?: (ctx: Pen, image: Sprite, width: number, height: number, size: number) => void;
}

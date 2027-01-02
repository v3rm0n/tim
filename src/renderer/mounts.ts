import { getPartDimensions } from '../engine/partCatalog';
import { partModule } from '../parts/registry';
import { Point, RuntimePartState } from '../types/game';
import { LightPass, paintSprite } from './lighting';
import { type BakedSprite, paint, sheen } from './finishes';
import { getSprite } from './spriteAtlas';
import { laserMounts, nearestPegHole, type PegGrid, shelfMount } from './pegGrid';
import { plankSprite } from './materials';

type Finish = 'steel' | 'wood' | 'brass';
type Pen = CanvasRenderingContext2D;

// Only extend the plain strip between the rolled lip and screw. The
// crosshead in the 198 × 270 texture sits at (99, 193), over the hole.
const brackets = new Map<number, BakedSprite>();
export function bracketFrame(reach: number) {
  const part = getSprite('bracket');
  if (!part) return null;
  const cached = brackets.get(reach);
  if (cached) return cached;
  const frame = paint(18, reach + 7, ctx => {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(part, 0, 0, 198, 77, 0, 0, 18, 7);
    ctx.drawImage(part, 0, 77, 198, 39, 0, 7, 18, reach - 14);
    ctx.drawImage(part, 0, 116, 198, 154, 0, reach - 7, 18, 14);
    // Keep the crosshead legible under the shelf at playing scale.
    ctx.drawImage(part, 65, 159, 68, 68, 5, reach - 4, 8, 8);
  });
  brackets.set(reach, frame);
  return frame;
}

let dowel: BakedSprite | undefined;

function dowelHead() {
  const end = getSprite('dowel');
  if (!end) return null;
  return dowel ??= paint(22, 22, ctx => {
    ctx.drawImage(end, 0, 0, 22, 22);
    // A maple end cap with the growth rings showing through the bevel.
    ctx.globalCompositeOperation = 'source-atop';
    const rim = ctx.createRadialGradient(9, 8, 1, 11, 11, 11);
    rim.addColorStop(0, '#fff3d3a6');
    rim.addColorStop(.64, '#f2d5a878');
    rim.addColorStop(.83, '#ffe4b68f');
    rim.addColorStop(1, '#6d3c25cc');
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, 22, 22);
  });
}

function mount(ctx: Pen, anchor: Point, hole: Point, finish: Finish, elevated: boolean) {
  const x = anchor.x - hole.x,
    y = anchor.y - hole.y;
  const length = Math.hypot(x, y);
  const brass = finish === 'brass';
  const width = brass ? 6 : 12;
  ctx.save();
  ctx.translate(hole.x, hole.y);
  if (!elevated) {
    const shadow = ctx.createRadialGradient(2, 3, 2, 2, 3, 13);
    shadow.addColorStop(0, '#3818086e');
    shadow.addColorStop(1, '#38180800');
    ctx.fillStyle = shadow;
    ctx.fillRect(-11, -10, 26, 26);
  }
  if (finish === 'steel') {
    const reach = Math.max(15, Math.round(length));
    const bracket = bracketFrame(reach);
    if (bracket) {
      ctx.rotate(Math.atan2(x, -y));
      paintSprite(ctx, bracket, -9, -reach, 18, reach + 7, 'surface', 6, elevated);
    }
    ctx.restore();
    return;
  }

  if (length > 2) {
    ctx.save();
    ctx.rotate(Math.atan2(x, -y));
    const colors = brass
      ? ['#6c4221', '#f5e1b5', '#d1aa6c', '#865a30', '#533018']
      : ['#82583b', '#f7ddb7', '#dcb992', '#b08a69', '#775034'];
    ctx.fillStyle = sheen(ctx.createLinearGradient(-width / 2, 0, width / 2, 0), colors);
    ctx.beginPath();
    ctx.roundRect(-width / 2, -length - 1, width, length + 3, 2);
    ctx.fill();
    ctx.restore();
  }

  const head = brass ? getSprite('fastener') : dowelHead();
  const radius = brass ? 7.5 : 11;
  if (head) paintSprite(ctx, head, -radius, -radius, radius * 2, radius * 2, 'surface', 6, elevated);
  ctx.restore();
}

export function drawMounts(ctx: Pen, state: RuntimePartState, elevated: boolean, pass: LightPass, grid?: PegGrid) {
  const dims = getPartDimensions(state.type, state.props);
  const style = state.locked ? 'steel' : 'wood';
  const c = Math.cos(state.angle),
    s = Math.sin(state.angle);
  function world(x: number, y: number) {
    return { x: state.x + x * c - y * s, y: state.y + x * s + y * c };
  }
  function peg(x: number, y: number, offset = 0, finish: Finish = style) {
    if (pass === 'cast') return;
    const a = world(x, y),
      target = world(x, y + offset);
    mount(ctx, a, nearestPegHole(target.x, target.y, grid), finish, elevated);
  }
  function pair(width: number, underside: number) {
    if (pass === 'cast') return;
    const left = shelfMount(state, state.angle, width, underside, -1, state.locked ? 15 : 12, grid);
    const right = shelfMount(state, state.angle, width, underside, 1, state.locked ? 15 : 12, grid);
    mount(ctx, left.anchor, left.hole, style, elevated);
    if (right.hole.x !== left.hole.x || right.hole.y !== left.hole.y) {
      mount(ctx, right.anchor, right.hole, style, elevated);
    }
  }
  function shelf(w: number, y: number, h: number) {
    ctx.save();
    ctx.translate(state.x, state.y);
    ctx.rotate(state.angle);
    paintSprite(ctx, plankSprite(w), -w / 2, y, w, h, pass, 22, elevated);
    ctx.restore();
  }

  const registeredMount = partModule(state.type)?.drawMounts;
  if (registeredMount) {
    registeredMount(dims, { peg, pair });
    return;
  }

  switch (state.type) {
    case 'bulb':
      peg(state.flipped ? 28 : -28, 12, 14, 'brass');
      break;
    case 'solar_panel':
    case 'jack_box':
      pair(dims.width, dims.height / 2);
      break;
    case 'magnifier':
      peg(36, 36, 4, 'brass');
      break;
    case 'brick_wall':
      pair(104, 20);
      break;
    case 'conveyor':
      pair(dims.width - 22, 19);
      break;
    case 'seesaw':
      pair(74, 29);
      break;
    case 'trampoline':
      pair(136, 19);
      break;
    case 'boxing_glove':
      peg(state.flipped ? 22 : -22, 0, 14, 'brass');
      break;
    case 'bellows':
      peg(state.flipped ? -26 : 26, 0, 12, 'brass');
      break;
    case 'spring':
      pair(74, 28);
      break;
    case 'chute': {
      const dir = state.flipped ? -1 : 1;
      peg(-52 * dir, -48);
      peg(48 * dir, 52);
      break;
    }
    case 'switch':
    case 'motor':
    case 'fan': {
      const w = state.type === 'switch' ? 84 : 96;
      const y = state.type === 'switch' ? 13 : state.type === 'fan' ? 34 : 33;
      pair(w, y + 14);
      shelf(w, y, 14);
      break;
    }
    case 'fuse':
      peg((state.flipped ? 1 : -1) * (dims.width / 2 - 14), 0, 0, 'brass');
      peg((state.flipped ? -1 : 1) * dims.width / 2, 0, 0, 'brass');
      break;
    case 'pulley':
    case 'eye_hook':
    case 'gerbil':
      peg(0, 0, 0, 'brass');
      break;
    case 'generator':
    case 'gear':
    case 'windmill':
      peg(0, 0, 10, 'brass');
      break;
    case 'scissors':
      peg(-5, 0, 0, 'brass');
      break;
    case 'magnet':
      // Support the bend from below, leaving the space between the poles open.
      peg(0, 24, 16);
      break;
    case 'trapdoor':
      peg((dims.width / 2 - 8) * (state.flipped ? 1 : -1), 4, 12);
      break;
    case 'laser':
      if (pass === 'cast') break;
      for (const { anchor, hole } of laserMounts(state, state.angle, state.locked ? 15 : 12, grid)) {
        mount(ctx, anchor, hole, style, elevated);
      }
      break;
    case 'sensor':
      peg(0, 4, 8);
      break;
    case 'basket': {
      // Short clips fasten the basket at the rear hoop, clear of the opening.
      const y = -dims.height / 2 + 5;
      if (pass !== 'cast') {
        for (const side of [-1, 1]) {
          const anchor = { x: state.x + side * dims.width * 0.34, y: state.y + y };
          mount(ctx, anchor, nearestPegHole(anchor.x, anchor.y, grid), 'brass', elevated);
        }
      }
      const back = getSprite('basketBack');
      if (back) {
        ctx.save();
        // Keep the rear ribs distinct from the mesh drawn over a caught ball.
        ctx.globalAlpha *= 0.62;
        ctx.imageSmoothingQuality = 'medium';
        paintSprite(
          ctx,
          back,
          state.x - dims.width / 2,
          state.y - dims.height / 2,
          dims.width,
          dims.height,
          pass,
          12,
          elevated
        );
        ctx.restore();
      }
      break;
    }
  }
}

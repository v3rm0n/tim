import { drawFuse } from './power';
import { drawConnectors } from './connectors';
import { drawBurst } from './sparks';
import { drawBulbGlow, drawFlashlightGlow } from './beams';
import { drawCandleFire, drawExhaust, litRocket } from './fire';
import { oval, screw } from './finishes';
import { drawJackBody, drawJackTop } from './jackBox';
import { drawMischief } from './mischief';
import { gearSprite, pulleySprite, shearSprite } from './machinery';
import { drawRunner } from './gerbil';
import { bladeSpread } from '../engine/scissors';
import { partModule } from '../parts/registry';
import { drawPlankIcon } from '../parts/plank';
import { drawHub, springFrame, steelBallLayers, switchFrame, trapdoorFrame } from './bench';
import { drawConveyor } from './conveyor';
import { drawBelt } from './belt';
import { shaft } from './linkGeometry';
import { isLinkType, PartType, RuntimePartState, TrayType } from '../types/game';
import { getLinkPortPos, trapdoorPose } from '../engine/geometry';
import { loosePlug, senderPin, type Ports } from '../engine/connectors';
import { getPartDimensions, isSupply, PART_CATALOG, takesPower } from '../engine/partCatalog';
import { getSprite } from './spriteAtlas';
import { LightPass, paintSprite, Sprite } from './lighting';
import { bracketFrame, drawMounts } from './mounts';
import type { PegGrid } from './pegGrid';

export { nearestPegHole } from './pegGrid';

// Each cycle goes from full extension through landing and a planted
// forepaw to the crouch before the next push-off.
const strides = {
  cat: ['catStride', 'catLand', 'cat', 'catTuck'],
  mouse: ['mouseStride', 'mouseLand', 'mouse', 'mouseTuck'],
} as const;

// The handle sits behind a falling weight, the near edge of the pail in front.
export function drawBucketFront(ctx: CanvasRenderingContext2D, state: RuntimePartState) {
  const img = getSprite('bucket');
  if (!img) return;
  const { width, height } = getPartDimensions(state.type, state.props);
  ctx.save();
  ctx.translate(state.x, state.y);
  ctx.rotate(state.angle);
  ctx.beginPath();
  ctx.moveTo(-width / 2, -17);
  ctx.quadraticCurveTo(0, -13, width / 2, -17);
  ctx.lineTo(width / 2, height);
  ctx.lineTo(-width / 2, height);
  ctx.clip();
  ctx.drawImage(img, -width / 2, -height / 2 - 14, width, height + 16);
  ctx.restore();
}

function directionArrow(ctx: CanvasRenderingContext2D, r: number, state: RuntimePartState) {
  const dir = state.flipped ? -1 : 1;
  ctx.save();
  ctx.strokeStyle = state.powered ? 'rgba(78, 127, 133, 0.82)' : 'rgba(130, 122, 112, 0.42)';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -2, r + 9, -Math.PI * 0.82, -Math.PI * 0.56);
  ctx.stroke();
  const tipA = dir > 0 ? -Math.PI * 0.56 : -Math.PI * 0.82;
  const tx = Math.cos(tipA) * (r + 9);
  const ty = -2 + Math.sin(tipA) * (r + 9);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  ctx.translate(tx, ty);
  ctx.rotate(tipA + (dir * Math.PI) / 2);
  ctx.moveTo(5, 0);
  ctx.lineTo(-3, -3.5);
  ctx.lineTo(-3, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPart(
  ctx: CanvasRenderingContext2D,
  state: RuntimePartState,
  options?: { elevated?: boolean; isPreviewIcon?: boolean; pass?: LightPass; grid?: PegGrid; skipMounts?: boolean; deferBeltForeground?: boolean }
): void {
  if (state.sheltered || state.popped) return;
  if (state.broken || state.spent || state.exited) {
    if (options?.pass !== 'cast') drawBurst(ctx, state);
    return;
  }

  const elevated = options?.elevated ?? false;
  const isIcon = options?.isPreviewIcon ?? false;
  const dims = getPartDimensions(state.type, state.props);

  const pass = options?.pass ?? 'both';
  if (!isIcon && !options?.skipMounts) drawMounts(ctx, state, elevated, pass, options?.grid);

  function sprite(img: Sprite, x: number, y: number, w: number, h: number, depth = 22) {
    paintSprite(ctx, img, x, y, w, h, pass, depth, elevated, isIcon);
  }
  const details = !isIcon && pass !== 'cast';
  ctx.save();
  if (details && state.props?.requiresPower && !state.supplied) ctx.globalAlpha *= 0.62;
  else if (details && state.awaitingSignal) ctx.globalAlpha *= 0.85;
  ctx.translate(state.x, state.y);
  const registered = partModule(state.type);
  if (registered) {
    registered.draw({ ctx, part: state, size: dims, sprite, details });
    ctx.restore();
    return;
  }

  switch (state.type) {
    case 'cat':
    case 'mouse': {
      const cat = state.type === 'cat';
      const phase = state.spinAngle ?? 0;
      const cycle = strides[state.type];
      const frame = Math.round(Math.abs(phase) * cycle.length / (2 * Math.PI)) % cycle.length;
      const name = state.powered ? cycle[frame] : state.type;
      const sp = getSprite(name) ?? getSprite(state.type);
      if (!sp) break;
      if (state.flipped) ctx.scale(-1, 1);
      // All poses are packed at 4x, with the lowest paw on the bottom edge.
      const w = sp.width / 4, h = sp.height / 4;
      const lift = state.powered ? Math.max(0, Math.cos(phase)) * (cat ? 2 : 1.5) : 0;
      ctx.translate(0, dims.height / 2 - lift);
      if (cat && state.triggered) {
        // Watch the fish without pushing the planted paw through the shelf.
        ctx.translate(10, 0);
        ctx.rotate(0.075);
        ctx.translate(-10, 0);
      }
      sprite(sp, -w / 2, -h, w, h, cat ? 18 : 12);
      break;
    }
    case 'mouse_hole':
    case 'solar_panel':
    case 'fishbowl':
    case 'bulb': {
      if (state.type === 'fishbowl') ctx.rotate(state.angle);
      const name = state.type === 'mouse_hole' && state.triggered ? 'occupied'
        : state.type === 'bulb' && state.powered ? 'bulbOn' : state.type;
      const sp = getSprite(name) ?? getSprite(state.type);
      if (state.flipped) ctx.scale(-1, 1);
      if (details && state.type === 'bulb' && state.powered) {
        const glow = ctx.createRadialGradient(20, 0, 12, 20, 0, 78);
        glow.addColorStop(0, '#ffdd77af');
        glow.addColorStop(1, '#ffcf5600');
        oval(ctx, 20, 0, 78, 78, glow);
      }
      if (sp) sprite(sp, -dims.width / 2, -dims.height / 2, dims.width, dims.height,
        state.type === 'mouse_hole' ? 5 : state.type === 'solar_panel' ? 9 : 18);
      if (details && state.type === 'bulb' && state.powered) drawBulbGlow(ctx);
      break;
    }
    case 'jack_box':
      drawJackBody(ctx, state, pass, elevated, isIcon);
      if (!options?.deferBeltForeground) drawJackTop(ctx, state, pass, elevated, isIcon);
      break;
    case 'flashlight':
    case 'magnifier':
    case 'rocket':
    case 'brick_wall': {
      ctx.rotate(state.angle);
      if (state.flipped) ctx.scale(-1, 1);
      const sp = state.type === 'rocket' && state.powered && !isIcon ? litRocket() : getSprite(state.type);
      if (sp) {
        if (state.type === 'magnifier') sprite(sp, -30, -30, 76, 76, 14);
        else if (state.type === 'flashlight') sprite(sp, -48, -24, 96, 48, 16);
        else sprite(sp, -dims.width / 2, -dims.height / 2, dims.width, dims.height, 16);
      }
      if (details && state.type === 'flashlight' && state.powered) drawFlashlightGlow(ctx);
      if (details && state.type === 'rocket' && state.powered) drawExhaust(ctx, state);
      break;
    }
    case 'rubber_ball': {
      const r = dims.radius ?? 20;
      const sp = getSprite('rubber_ball');
      if (sp) {
        sprite(sp, -r, -r, r * 2, r * 2);
      }
      break;
    }

    case 'steel_ball': {
      const r = dims.radius ?? 28;
      const ball = steelBallLayers();
      if (!ball) break;
      sprite(ball.steel, -r, -r, r * 2, r * 2);
      if (pass !== 'cast') {
        ctx.rotate(state.angle);
        ctx.drawImage(ball.holes, -r, -r, r * 2, r * 2);
      }
      break;
    }

    case 'domino': {
      ctx.rotate(state.angle);
      const sp = getSprite('domino');
      if (sp) {
        if (!isIcon) ctx.imageSmoothingQuality = 'medium';
        const dw = dims.width + 2;
        const dh = dims.height;
        sprite(sp, -dw / 2, -dh / 2, dw, dh, 28);
      }
      break;
    }

    case 'balloon': {
      if (state.tethered) ctx.rotate(state.angle);
      const sp = getSprite('balloon');
      if (sp) {
        const dw = 54;
        const dh = 84;
        sprite(sp, -dw / 2, -32, dw, dh);
      }
      break;
    }

    case 'pin': {
      const sp = getSprite('pin');
      if (sp) {
        const dw = 26;
        const dh = 33;
        sprite(sp, -dw / 2, -13, dw, dh, 10);
      }
      break;
    }

    case 'chute': {
      ctx.rotate(state.angle);
      if (state.flipped) ctx.scale(-1, 1);
      const sp = getSprite('chute');
      if (sp) sprite(sp, -dims.width / 2, -dims.height / 2, dims.width, dims.height);
      break;
    }

    case 'seesaw': {
      const stand = getSprite('seesaw_fulcrum');
      const beam = getSprite('seesaw_beam');
      if (!stand || !beam) break;
      if (!isIcon) ctx.imageSmoothingQuality = 'medium';
      ctx.translate(0, -16);
      sprite(stand, -37, -9, 74, 55, 17);
      ctx.save();
      ctx.rotate(state.beamAngle ?? 0);
      sprite(beam, -dims.width / 2, -9, dims.width, 18);
      ctx.restore();
      if (pass !== 'cast') drawHub(ctx, stand, 0, 0, 7.8, 0, 269, 66, 57);
      break;
    }

    case 'trampoline':
    case 'boxing_glove':
    case 'bellows':
      drawMischief(ctx, state, pass, elevated, isIcon);
      break;

    case 'spring': {
      ctx.rotate(state.angle);
      const frame = springFrame(state.animProgress ?? 0);
      if (frame) {
        const height = frame.height / 4;
        if (!isIcon) ctx.imageSmoothingQuality = 'medium';
        sprite(frame, -37, 30 - height, 74, height);
      }
      break;
    }

    case 'gear':
    case 'windmill': {
      if (!isIcon) ctx.imageSmoothingQuality = 'medium';
      const image = state.type === 'gear' ? gearSprite() : getSprite('windmill');
      const size = state.type === 'gear' ? 92 : 104;
      if (details && (state.type === 'windmill' || state.powered)) directionArrow(ctx, size / 2, state);
      ctx.rotate(state.spinAngle ?? 0);
      if (image) sprite(image, -size / 2, -size / 2, size, size);
      break;
    }
    case 'scissors': {
      if (!isIcon) ctx.imageSmoothingQuality = 'medium';
      ctx.rotate(state.angle);
      ctx.translate(-5, 0);
      const spread = bladeSpread(state.animProgress);
      const blade = shearSprite();
      if (!blade) break;
      for (const top of [false, true]) {
        ctx.save();
        ctx.rotate(top ? -spread : spread);
        if (!top) ctx.scale(1, -1);
        sprite(blade, -45, -20, 104, 40, top ? 18 : 15);
        ctx.restore();
      }
      break;
    }
    case 'gerbil': {
      const rim = getSprite('gerbil');
      if (rim) {
        ctx.save();
        ctx.rotate(state.spinAngle ?? 0);
        sprite(rim, -61, -61, 122, 122);
        ctx.restore();
      }
      if (details) directionArrow(ctx, 60, state);
      if (!options?.deferBeltForeground) drawRunner(ctx, state, pass, elevated, isIcon);
      break;
    }
    case 'generator': {
      const housing = getSprite('generator');
      if (housing) sprite(housing, -41, -41, 82, 82);
      if (pass !== 'cast') {
        ctx.rotate(state.spinAngle ?? 0);
        screw(ctx, 0, 0, 5, true);
      }
      break;
    }
    case 'candle': {
      const candle = getSprite('candle');
      ctx.save();
      ctx.rotate(state.angle);
      if (candle) sprite(candle, -19, -31, 38, 62);
      ctx.restore();
      if (pass !== 'cast') drawCandleFire(ctx, state);
      break;
    }
    case 'fuse':
      drawFuse(ctx, state, isIcon, pass === 'cast');
      break;
    case 'motor': {
      const r = dims.radius ?? 36;
      const body = getSprite('motor_body');
      if (!body) break;
      if (!isIcon) ctx.imageSmoothingQuality = 'medium';
      sprite(body, -35, -37, 70, 72);
      if (pass !== 'cast') {
        // A brass pinion inside the belt, concentric with the steel hub.
        const pinion = gearSprite();
        const spin = state.spinAngle ?? 0;
        if (pinion) drawHub(ctx, pinion, 0, -3, 14, spin, pinion.width / 2, pinion.height / 2, pinion.width / 2);
        drawHub(ctx, body, 0, -3, 5, spin, 231, 234, 32);
      }
      if (details) directionArrow(ctx, r, state);
      break;
    }

    case 'conveyor':
      drawConveyor(ctx, state, dims.width, sprite, pass !== 'cast', isIcon);
      break;

    case 'eye_hook': {
      const sp = getSprite('eye_hook');
      if (sp) {
        if (pass !== 'cast' && !isIcon) {
          ctx.fillStyle = '#3a281c';
          ctx.beginPath();
          ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
          ctx.fill();
        }
        sprite(sp, -18, -18, 36, 36, 14);
      }
      break;
    }
    case 'pulley': {
      const r = dims.radius ?? 24;
      if (!isIcon) ctx.imageSmoothingQuality = 'medium';
      const sp = pulleySprite();
      if (sp) {
        ctx.save();
        ctx.rotate(state.spinAngle ?? 0);
        sprite(sp, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
      break;
    }

    case 'bucket': {
      ctx.rotate(state.angle);
      const sp = getSprite('bucket');
      if (sp) {
        const bw = dims.width;
        const bh = dims.height + 16;
        sprite(sp, -bw / 2, -bh / 2 - 6, bw, bh);
      }
      break;
    }

    case 'fan': {
      const body = getSprite('fan');
      const rotor = getSprite('fanRotor');
      const guard = getSprite('fanGuard');
      if (!body || !rotor || !guard) break;
      if (!isIcon) ctx.imageSmoothingQuality = 'medium';
      ctx.rotate(state.angle);
      if (state.flipped) ctx.scale(-1, 1);
      // Register all three layers at the spindle. Only the blades turn,
      // in their own plane before projection into the side view.
      ctx.translate(16, -24);
      sprite(body, -54, -19, 54, 78);
      ctx.save();
      ctx.scale(0.44, 1);
      // Stagger the resting blades against the guard wires at tray size.
      ctx.rotate((state.spinAngle ?? 0) + Math.PI / 6);
      sprite(rotor, -27, -27, 54, 54);
      ctx.restore();
      sprite(guard, -17, -33, 40, 68);
      break;
    }

    case 'magnet': {
      ctx.rotate(state.angle);
      if (state.flipped) ctx.scale(-1, 1);
      const sp = getSprite('magnet');
      if (sp) sprite(sp, -30, -33, 60, 64);
      break;
    }

    case 'switch': {
      const sp = switchFrame(Boolean(state.triggered));
      if (sp) sprite(sp, -36, -20, 72, 36);
      break;
    }

    case 'trapdoor': {
      const w = dims.width;
      const h = dims.height;
      const { hinge, angle, dir } = trapdoorPose(state);
      ctx.save();
      ctx.translate(hinge.x - state.x, 0);
      ctx.rotate(angle);
      if (dir < 0) ctx.scale(-1, 1);
      const sp = trapdoorFrame();
      if (sp) {
        sprite(sp, -8, -h / 2, w, h);
      }
      ctx.restore();
      break;
    }

    case 'laser': {
      ctx.rotate(state.angle);
      if (state.flipped) ctx.scale(-1, 1);
      const sp = getSprite('laser');
      if (sp) {
        const lw = 84;
        const lh = 48;
        sprite(sp, -lw / 2, -lh / 2, lw, lh);
      }
      break;
    }

    case 'sensor': {
      const r = dims.radius ?? 22;
      const lit = Boolean(state.triggered);
      const sp = getSprite('sensor');
      if (sp) {
        sprite(sp, -r - 2, -r - 2, (r + 2) * 2, (r + 2) * 2);
      }
      if (lit && details) {
        ctx.save();
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r + 10);
        glow.addColorStop(0, 'rgba(255, 245, 190, 0.92)');
        glow.addColorStop(0.45, 'rgba(255, 180, 50, 0.55)');
        glow.addColorStop(1, 'rgba(255, 140, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'basket': {
      const w = dims.width;
      const h = dims.height;
      const sp = getSprite('basket');
      if (sp) {
        if (!isIcon) ctx.imageSmoothingQuality = 'medium';
        sprite(sp, -w / 2, -h / 2, w, h);
      }
      if (state.goalTriggered && details) {
        ctx.save();
        const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, w * 0.65);
        glow.addColorStop(0, 'rgba(255, 224, 128, 0.35)');
        glow.addColorStop(1, 'rgba(255, 205, 80, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

  }

  // Show the required load on the basket front.
  const target = state.props?.requiresPull ? 'bucket' : state.props?.acceptBall;
  if (details && target && target !== 'any' && state.type === 'basket') {
    const badge = getSprite(target);
    if (badge) {
      const x = 0, y = 7;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#58432c';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#f2d394';
      ctx.stroke();
      ctx.drawImage(badge, x - 9, y - 9, 18, 18);
    }
  }

  ctx.restore();
}

/** Render a crisp photoreal sprite thumbnail onto a small UI canvas (Tray, Sandbox, Level Select) */
// A few campaign tiles illustrate how pieces work together. Keep the inventory
// thumbnails single so the player can always tell what they're picking up.
function drawLevelIllustration(ctx: CanvasRenderingContext2D, type: PartType, size: number, load?: PartType) {
  function piece(kind: PartType, x: number, y: number, scale = 1) {
    const part = {
      id: 'mini', type: kind, x, y, angle: 0, flipped: false, locked: false,
      props: kind === 'conveyor' ? { width: 108 } : undefined,
      powered: true, beamAngle: -.14,
      puffProgress: !load && kind === 'jack_box' ? .52 : undefined,
    };
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    drawPart(ctx, { ...part, x: 0, y: 0 }, { isPreviewIcon: true });
    ctx.restore();
    return { part, scale };
  }

  ctx.scale(size / 100, size / 100);
  switch (type) {
    case 'plank': {
      const bracket = bracketFrame(22);
      if (bracket) {
        ctx.fillStyle = '#62594d';
        ctx.beginPath();
        ctx.ellipse(74, 70, 13, 3, 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.drawImage(bracket, 66, 36, 16, 35);
      }
      const board = getSprite('plank');
      ctx.translate(50, 54);
      if (board) drawPlankIcon(ctx, board);
      break;
    }
    case 'laser': {
      ctx.translate(49, 51);
      ctx.rotate(-0.48);
      ctx.fillStyle = '#dc6b54';
      ctx.fillRect(30, -1.4, 25, 2.8);
      piece('laser', -6, 0, .93);
      break;
    }
    case 'mouse':
      piece('mouse', 50, 50, 1.56);
      break;
    case 'mouse_hole':
      piece('mouse_hole', 65, 50, .94);
      piece('mouse', 27, 68, .84);
      break;
    case 'jack_box':
      if (load) {
        piece('jack_box', 50, 65, .77);
        piece(load, 48, 21, .94);
      } else piece('jack_box', 44, 74, .56);
      break;
    case 'domino':
      for (let i = 3; i >= 0; i--) {
        ctx.save();
        ctx.translate(7 + i * 21, 28 - i * 4);
        ctx.transform(1, -.29, 0, 1, 0, 0);
        piece('domino', 10, 32);
        ctx.restore();
      }
      break;
    case 'seesaw':
      piece('seesaw', 50, 64, .48);
      piece('rubber_ball', 84, 36, .65);
      break;
    case 'conveyor':
      piece('conveyor', 50, 65, .86);
      piece(load ?? 'rubber_ball', 28, load === 'steel_ball' ? 28 : 33, .85);
      break;
    case 'motor': {
      const motor = piece('motor', 27, 62, .72);
      const conveyor = piece('conveyor', 71, 29, .52);
      drawBelt(ctx, shaft(motor.part, motor.scale), shaft(conveyor.part, conveyor.scale), 0, true);
      break;
    }
    default:
      return false;
  }
  return true;
}

// Fit the whole assembly, including the free end of the cord or pin. The
// collision box alone would crop the very detail that distinguishes the part.
function connectorIcon(ctx: CanvasRenderingContext2D, type: PartType, size: number, ports: Ports, powered: boolean) {
  const props = type === 'fuse' ? { width: 66 } : type === 'conveyor' ? { width: 108 } : undefined;
  const part = { id: 'thumb', type, x: 0, y: 0, angle: 0, flipped: false, locked: false, powered, props };
  const { width, height } = getPartDimensions(type, props);
  const jack = ports.wire ? getLinkPortPos(part, 'wire') : undefined;
  const plug = ports.power && takesPower(type) ? loosePlug(part, true).port : undefined;
  const pin = ports.wire && PART_CATALOG[type].wireSource ? senderPin(part).port : undefined;
  const left = Math.min(-width / 2 - (type === 'fuse' ? 8 : 0), jack ? jack.x - 10 : 0);
  const top = type === 'fan' || type === 'candle' ? -58 : Math.min(-height / 2, jack ? jack.y - 10 : 0);
  const right = Math.max(width / 2, jack ? jack.x + 10 : 0, plug ? plug.x + 16 : 0, pin ? pin.x + 5 : 0);
  const bottom = Math.max(height / 2, jack ? jack.y + 10 : 0, plug ? plug.y + 10 : 0, type === 'balloon' ? 52 : 0);
  const scale = size * 0.85 / Math.max(right - left, bottom - top);
  ctx.translate(size / 2, size / 2);
  ctx.scale(scale, scale);
  ctx.translate(-(left + right) / 2, -(top + bottom) / 2);
  drawPart(ctx, part, { isPreviewIcon: true });
  drawConnectors(ctx, part, ports, false, undefined, true);
}

export function drawPartThumbnail(canvas: HTMLCanvasElement, type: TrayType, ports: Ports, size = 52, levelIcon = false,
  load?: PartType, initiallyPowered = true, pixelSize?: number): void {
  const powered = type === 'candle' ? initiallyPowered : true;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const px = Math.max(1, Math.round(pixelSize ?? size * dpr));
  const scale = px / size;
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, px, px);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';
  if (levelIcon && !isLinkType(type)) {
    ctx.save();
    const illustrated = drawLevelIllustration(ctx, type, size, load);
    ctx.restore();
    if (illustrated) {
      ctx.restore();
      return;
    }
  }

  if (!isLinkType(type)) {
    const spec = PART_CATALOG[type];
    if (isSupply(type) || takesPower(type) || type === 'fuse' || spec.wireSource || spec.wireTarget) {
      connectorIcon(ctx, type, size, ports, powered);
      ctx.restore();
      return;
    }

    if (type === 'cat' || type === 'mouse' || type === 'jack_box' || type === 'bulb' ||
      type === 'spring' || type === 'trampoline' || type === 'bellows' || type === 'boxing_glove' ||
      type === 'gerbil' || type === 'seesaw' || type === 'scissors') {
      const dims = getPartDimensions(type);
      const maxDim = Math.max(dims.width, dims.height, 50);
      const fitScale = Math.min(1, (size * 0.78) / maxDim);
      ctx.translate(size / 2, size / 2 + (type === 'seesaw' ? 4 : 1));
      ctx.scale(fitScale, fitScale);
      drawPart(
        ctx,
        {
          id: 'thumb',
          type,
          x: 0,
          y: 0,
          angle: 0,
          flipped: false,
          locked: false,
          powered,
          spinAngle: type === 'gerbil' ? 0.74 : 0,
          beamAngle: -0.14,
        },
        { isPreviewIcon: true }
      );
      ctx.restore();
      return;
    }
  }

  const sp = type === 'gear' ? gearSprite()
    : type === 'pulley' ? pulleySprite()
    : getSprite(type);
  if (!sp) {
    ctx.restore();
    return;
  }

  const pad = size * 0.095;
  const avail = size - pad * 2;
  const aspect = sp.width / Math.max(1, sp.height);
  let dw = avail;
  let dh = avail;
  if (aspect > 1) {
    dh = avail / aspect;
  } else {
    dw = avail * aspect;
  }

  ctx.translate(size / 2, size / 2);
  if (type === 'rocket') ctx.rotate(0.52);
  if (type === 'brick_wall') ctx.rotate(-0.3);
  ctx.shadowColor = 'rgba(54, 38, 22, 0.24)';
  ctx.shadowBlur = 4 * scale;
  ctx.shadowOffsetX = 1.5 * scale;
  ctx.shadowOffsetY = 2.5 * scale;
  const drawTrayIcon = isLinkType(type) ? undefined : partModule(type)?.drawTrayIcon;
  if (drawTrayIcon) {
    drawTrayIcon(ctx, sp, dw, dh, size);
    ctx.restore();
    return;
  }
  if (type === 'basket') {
    const back = getSprite('basketBack');
    if (back) {
      ctx.drawImage(back, -dw / 2, -dh / 2, dw, dh);
      ctx.shadowColor = 'transparent';
    }
  }
  ctx.drawImage(sp, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

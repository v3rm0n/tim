import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  FRAME_THICKNESS,
  GhostTrail,
  LaserSegment,
  Objective,
  PartInstance,
  PartLink,
  LinkType,
  Point,
  RuntimePartState,
  BalloonShard,
} from '../types/game';
import { drawRunner } from './gerbil';
import { drawSockets } from './power';
import { drawExit, drawLightBeam } from './sparks';
import { getLinkPortPos, selectionFrame } from '../engine/geometry';
import { getPartDimensions, PART_CATALOG, PUNCH_REACH } from '../engine/partCatalog';
import { getPegboardBackdrop } from './boardBackdrop';
import { Celebration, drawCelebration } from './celebration';
import { occupies, routeIds, Side } from '../engine/linkTargets';
import { CordView } from '../engine/tethers';
import { drawRope } from './rope';
import { drawBucketFront, drawPart } from './partRenderer';
import { drawMounts } from './mounts';

export interface RenderSceneOptions {
  parts: RuntimePartState[];
  links: PartLink[];
  ropes?: ReadonlyMap<string, CordView>;
  lasers: LaserSegment[];
  objectives?: Objective[];
  ghostTrails: GhostTrail[];
  particles: BalloonShard[];
  celebration: Celebration | null;
  mode: 'build' | 'play';
  selectedId: string | null;
  draggingId: string | null;
  rotating: boolean;
  overlapPoint: Point | null;
  linkDraft: {
    type: LinkType;
    fromId: string;
    cursorX: number;
    cursorY: number;
    validTargetIds: Set<string>;
    fromSide?: Side;
    viaIds: string[];
    fixed: PartLink[];
  } | null;
  timeSec: number;
}

export function renderScene(ctx: CanvasRenderingContext2D, opts: RenderSceneOptions): void {
  const {
    parts,
    links,
    lasers,
    ghostTrails,
    particles,
    celebration,
    mode,
    selectedId,
    draggingId,
    overlapPoint,
    linkDraft,
    timeSec,
  } = opts;

  const partMap = new Map<string, RuntimePartState>();
  for (const p of parts) partMap.set(p.id, p);

  // 1. Pre-baked native-Retina cream-birch pegboard & mitered oak frame
  const backdrop = getPegboardBackdrop(ctx.canvas.width, ctx.canvas.height);
  ctx.drawImage(backdrop, 0, 0, BOARD_WIDTH, BOARD_HEIGHT);
  for (const goal of opts.objectives ?? []) {
    if (goal.kind !== 'exit') continue;
    for (const id of goal.targets) {
      const target = partMap.get(id);
      if (target) drawExit(ctx, target, goal.edge);
    }
  }

  // 2. Last-run ghost trails (visible in build mode, subtle in play mode)
  if (ghostTrails.length > 0 && mode === 'build') {
    ctx.save();
    for (const trail of ghostTrails) {
      if (trail.points.length < 2) continue;
      ctx.strokeStyle = trail.color;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(trail.points[0].x, trail.points[0].y);
      for (let i = 1; i < trail.points.length; i++) {
        ctx.lineTo(trail.points[i].x, trail.points[i].y);
      }
      ctx.stroke();

      // Tiny directional arrowhead near the end of the ghost trail
      const last = trail.points[trail.points.length - 1];
      const prev = trail.points[Math.max(0, trail.points.length - 4)];
      const a = Math.atan2(last.y - prev.y, last.x - prev.x);
      ctx.setLineDash([]);
      ctx.fillStyle = trail.color;
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(last.x - Math.cos(a - 0.5) * 9, last.y - Math.sin(a - 0.5) * 9);
      ctx.lineTo(last.x - Math.cos(a + 0.5) * 9, last.y - Math.sin(a + 0.5) * 9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Put the cast shadows on the board, underneath the hardware, moving
  // objects and wires. Contact shadows are drawn with the surfaces below.
  ctx.save();
  ctx.beginPath();
  const inset = FRAME_THICKNESS;
  ctx.rect(inset, inset, BOARD_WIDTH - 2 * inset, BOARD_HEIGHT - 2 * inset);
  ctx.clip();
  for (const p of parts) {
    if (p.id !== draggingId) drawPart(ctx, p, { pass: 'cast' });
  }
  ctx.restore();

  // 3. Links (rubber drive belts, braided pulley ropes, dashed teal trigger wires)
  const blades = mode === 'build' ? parts.filter(p => p.type === 'scissors') : [];
  const fittings = drawLinks(ctx, links, partMap, timeSec, false, opts.ropes, blades);

  // 4. Force field visualizations (fan airflow ribbons & magnet concentric pull arcs)
  drawForceFields(ctx, parts, timeSec, mode);

  // 5. Parts (background structures -> dynamic balls/dominoes/balloons -> open wire baskets on top so balls sit INSIDE the mesh! -> dragged piece highest)
  const bgParts: RuntimePartState[] = [];
  const fgParts: RuntimePartState[] = [];
  const frontOverlayParts: RuntimePartState[] = [];
  let draggedPart: RuntimePartState | null = null;

  for (const p of parts) {
    if (p.id === draggingId) {
      draggedPart = p;
      continue;
    }
    if (p.type === 'basket') {
      frontOverlayParts.push(p);
    } else if (
      p.type === 'rubber_ball' ||
      p.type === 'steel_ball' ||
      p.type === 'cat' || p.type === 'mouse' || p.type === 'fishbowl' ||
      p.type === 'domino' ||
      p.type === 'balloon' ||
      p.type === 'rocket'
    ) {
      fgParts.push(p);
    } else {
      bgParts.push(p);
    }
  }

  for (const p of bgParts) drawPart(ctx, p, { pass: 'surface', deferRunner: true });
  // Drive belts wrap the front of the hubs. Twine and signal wires run behind.
  drawLinks(ctx, links, partMap, timeSec, true);
  // A downward belt runs behind the runner, even when it crosses the track.
  for (const p of bgParts) {
    if (p.type !== 'gerbil') continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    drawRunner(ctx, p, 'surface', false, false);
    ctx.restore();
  }
  for (const draw of fittings) draw();
  for (const p of frontOverlayParts) drawMounts(ctx, p, false, 'surface');
  for (const p of fgParts) drawPart(ctx, p, { pass: 'surface' });
  for (const p of bgParts) {
    if (p.type === 'bucket') drawBucketFront(ctx, p);
  }
  for (const p of frontOverlayParts) drawPart(ctx, p, { pass: 'surface', skipMounts: true });

  // The beam stays visible on the glass even while a mirror is being positioned.
  const draggingOptics = draggedPart && ['mirror', 'laser', 'flashlight', 'bulb', 'solar_panel', 'magnifier'].includes(draggedPart.type);
  if (draggedPart && draggingOptics) drawPart(ctx, draggedPart, { elevated: true });
  drawLasers(ctx, lasers);
  drawBalloonShards(ctx, particles);
  if (celebration) drawCelebration(ctx, celebration);

  if (draggedPart) {
    if (!draggingOptics) drawPart(ctx, draggedPart, { elevated: true });
    if (overlapPoint) drawOverlapWarning(ctx, draggedPart, overlapPoint);
  }

  drawSockets(ctx, parts, mode === 'build', lasers);

  // Build-mode selection bounding box, 15° rotate dial, and drag-link UX (Pass 2B)
  if (mode === 'build') {
    if (selectedId && !draggingId) {
      const sel = partMap.get(selectedId);
      if (sel) {
        drawSelectionOverlay(ctx, sel, opts.rotating);
      }
    }
    if (linkDraft) {
      drawLinkDraftOverlay(ctx, linkDraft, partMap);
    }
  }
}

function drawLinks(
  ctx: CanvasRenderingContext2D,
  links: PartLink[],
  partMap: Map<string, RuntimePartState>,
  timeSec: number,
  belts: boolean,
  ropes?: ReadonlyMap<string, CordView>,
  blades?: RuntimePartState[]
) {
  const fittings: (() => void)[] = [];
  for (const link of links) {
    if ((link.type === 'belt') !== belts) continue;
    const a = partMap.get(link.fromId);
    const b = partMap.get(link.toId);
    if (!a || !b) continue;

    if (link.type === 'belt') {
      // Taut matte charcoal rubber drive belt connecting motor and conveyor roller
      const pa = getLinkPortPos(a as PartInstance, 'belt');
      const pb = getLinkPortPos(b as PartInstance, 'belt');
      if (a.type === 'motor') pa.y -= 3;
      const angle = Math.atan2(pb.y - pa.y, pb.x - pa.x);
      const top = angle - Math.PI / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(pa.x, pa.y, a.type === 'motor' ? 17 : a.type === 'gerbil' ? 10 : 15, top + Math.PI, top);
      ctx.arc(pb.x, pb.y, b.type === 'gear' ? 15 : 11, top, top + Math.PI);
      ctx.closePath();
      ctx.strokeStyle = '#292421';
      ctx.lineWidth = 3.8;
      ctx.stroke();
      ctx.strokeStyle = '#635b52';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (a.powered) {
        ctx.strokeStyle = '#c9c0ad80';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 12]);
        ctx.lineDashOffset = -(a.spinAngle ?? 0) * 15;
        ctx.stroke();
      }
      ctx.restore();
    } else if (link.type === 'rope') {
      const guides = routeIds(link).map(id => partMap.get(id)).filter((p): p is RuntimePartState => p?.type === 'pulley');
      const cord = ropes?.get(link.id);
      if (cord || (!a.popped && !b.popped)) fittings.push(drawRope(ctx, a, b, guides, link, cord, blades));
    } else if (link.type === 'power') {
      const start = getLinkPortPos(a, 'power'), end = getLinkPortPos(b, 'power');
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.quadraticCurveTo((start.x + end.x) / 2, (start.y + end.y) / 2 + 64, end.x, end.y);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#79522d';
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = a.powered ? '#ffd15c' : '#c69456';
      ctx.stroke();
      if (a.powered) {
        ctx.setLineDash([6, 14]);
        ctx.lineDashOffset = -timeSec * 44;
        ctx.strokeStyle = '#fff6b8';
        ctx.stroke();
      }
      ctx.restore();
    } else if (link.type === 'wire') {
      // Dashed muted-teal trigger wire (Pass 2B signature!)
      const pa = getLinkPortPos(a as PartInstance, 'wire');
      const pb = getLinkPortPos(b as PartInstance, 'wire');
      const midX = (pa.x + pb.x) / 2;
      const sag = Math.min(55, Math.hypot(pb.x - pa.x, pb.y - pa.y) * 0.22);
      const midY = (pa.y + pb.y) / 2 + sag;
      const active = Boolean(a.triggered);

      ctx.save();
      ctx.strokeStyle = active ? '#2E9E8F' : 'rgba(79, 126, 132, 0.72)';
      ctx.lineWidth = active ? 3.2 : 2.5;
      ctx.setLineDash([8, 6]);
      if (active) {
        ctx.lineDashOffset = -timeSec * 36;
      }
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.quadraticCurveTo(midX, midY, pb.x, pb.y);
      ctx.stroke();

      ctx.restore();

      // The lead passes behind the machine. Its two sockets stay visible on top.
      fittings.push(() => {
        ctx.save();
        for (const p of [pa, pb]) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#fffaf0';
          ctx.fill();
          ctx.strokeStyle = active ? '#1d7469' : '#4f7e84';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
          ctx.fillStyle = active ? '#36c7a6' : '#598488';
          ctx.fill();
        }
        ctx.restore();
      });
    }
  }
  return fittings;
}

function drawForceFields(
  ctx: CanvasRenderingContext2D,
  parts: RuntimePartState[],
  timeSec: number,
  mode: 'build' | 'play'
): void {
  for (const p of parts) {
    if (p.type === 'bellows' && p.powered && mode === 'play') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.scale(p.flipped ? -1 : 1, 1);
      const progress = p.puffProgress ?? 0;
      ctx.globalAlpha = 1 - progress ** 3;
      ctx.translate(64, 0);
      ctx.scale(0.35 + progress * 0.75, 0.55 + progress * 0.6);
      ctx.translate(-64, 0);
      const gust = ctx.createLinearGradient(64, 0, 310, 0);
      gust.addColorStop(0, '#fff9de44');
      gust.addColorStop(0.25, '#fffef5');
      gust.addColorStop(1, '#ffffff00');
      ctx.strokeStyle = gust;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(63, 3 * i);
        ctx.bezierCurveTo(115, i * 4, 225, i * 49, 311, i * 38);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (p.type === 'fan' && p.powered && mode === 'play') {
      const spin = p.spinAngle ?? 0;
      const dirSign = p.flipped ? -1 : 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.scale(dirSign, 1);
      ctx.translate(0, -21);
      const wind = ctx.createLinearGradient(26, 0, 164, 0);
      wind.addColorStop(0, '#ffffff00');
      wind.addColorStop(0.35, '#ffffffed');
      wind.addColorStop(0.72, '#ffffffcd');
      wind.addColorStop(1, '#ffffff00');
      ctx.strokeStyle = wind;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        const y = i * 14;
        const bend = Math.sin(spin / 6 + i * 2) * 8;
        ctx.beginPath();
        ctx.moveTo(27, y);
        ctx.bezierCurveTo(76, y + bend, 92, y - bend, 119, y * 1.52);
        ctx.quadraticCurveTo(143, y * 1.8 + bend, 164, y * 1.8);
        ctx.lineWidth = 10;
        ctx.globalAlpha = 0.22;
        ctx.stroke();
        ctx.lineWidth = 3.3;
        ctx.globalAlpha = 0.84;
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([15, 108]);
        ctx.lineDashOffset = -spin * 4.5 + i * 42;
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    if (p.type === 'magnet' && (p.powered || mode === 'build')) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      // The loops end in the pole shoes. Keep the curves fixed so the
      // dashes can move continuously without jumping at the end of a pulse.
      ctx.strokeStyle = '#427477';
      ctx.lineWidth = 1.65;
      ctx.lineCap = 'round';
      ctx.setLineDash([3, 5]);
      ctx.lineDashOffset = p.powered ? -timeSec * 17 : 0;
      for (let i = 0; i < 3; i++) {
        const spread = 17 + 20 * i;
        const top = -55 - 24 * i;
        const pole = 15 + i * 4;
        ctx.globalAlpha = (p.powered ? 0.64 : 0.2) * (1 - 0.26 * i);
        ctx.beginPath();
        ctx.moveTo(-pole, -31);
        ctx.bezierCurveTo(-spread, top, spread, top, pole, -31);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function drawLasers(ctx: CanvasRenderingContext2D, lasers: LaserSegment[]): void {
  if (lasers.length === 0) return;
  for (const seg of lasers) {
    if (seg.warm || seg.focusing) drawLightBeam(ctx, seg);
  }
  lasers = lasers.filter(s => !s.warm && !s.focusing);
  if (!lasers.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // One connected subpath per emitter. Keep every layer continuous through
  // the bends, so a new end cap or halo never paints over the hot core.
  ctx.beginPath();
  for (const seg of lasers) {
    if (seg.startsBeam) ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
  }

  function stroke(width: number, color: string) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  stroke(17, 'rgba(255, 65, 36, 0.045)');
  stroke(12, 'rgba(255, 65, 36, 0.075)');
  stroke(8, 'rgba(255, 61, 31, 0.14)');
  stroke(5, 'rgba(255, 54, 28, 0.28)');
  stroke(3, '#fb462b');
  stroke(1.4, '#ffb290');

  // A single highlight on the glass at each turn, after the whole beam.
  for (const seg of lasers) {
    if (!seg.hitReflect && !seg.hitSensor) continue;
    const { x2: x, y2: y, hitSensor } = seg;
    const radius = hitSensor ? 14 : 10;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, '#fffce9');
    glow.addColorStop(0.16, hitSensor ? '#ffeb9e' : '#ffdac6');
    glow.addColorStop(0.42, hitSensor ? '#ffb42cbd' : '#ff4c3178');
    glow.addColorStop(1, '#ff452000');
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  ctx.restore();
}

function drawBalloonShards(ctx: CanvasRenderingContext2D, particles: BalloonShard[]) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.lineTo(p.size, p.size);
    ctx.lineTo(-p.size, p.size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawSelectionOverlay(ctx: CanvasRenderingContext2D, part: RuntimePartState, rotating: boolean): void {
  const { halfWidth, halfHeight, handle, side } = selectionFrame(part);
  ctx.save();
  ctx.translate(part.x, part.y);
  ctx.lineWidth = 1.8;
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = part.locked ? '#93682c' : '#507f80';
  ctx.strokeRect(-halfWidth, -halfHeight, halfWidth * 2, halfHeight * 2);
  if (part.locked) {
    ctx.restore();
    return;
  }

  if (part.type === 'boxing_glove') {
    ctx.save();
    ctx.rotate(part.angle);
    if (part.flipped) ctx.scale(-1, 1);
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.roundRect(PUNCH_REACH + 14, -19, 48, 38, 7);
    ctx.fillStyle = '#d165471a';
    ctx.fill();
    ctx.strokeStyle = '#aa472c';
    ctx.stroke();
    ctx.restore();
  }

  ctx.setLineDash([]);
  ctx.fillStyle = '#fffdf6';
  for (const x of [-halfWidth, halfWidth]) {
    for (const y of [-halfHeight, halfHeight]) {
      ctx.fillRect(x - 4, y - 4, 8, 8);
      ctx.strokeRect(x - 4, y - 4, 8, 8);
    }
  }
  ctx.restore();

  if (!PART_CATALOG[part.type].rotatable) return;
  ctx.save();
  ctx.translate(handle.x, handle.y);
  ctx.save();
  ctx.scale(side, 1);
  // A fixed-radius scale keeps the 15° divisions readable even on short parts.
  ctx.strokeStyle = '#537f80';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-25, 0, 62, -Math.PI / 4, Math.PI / 4);
  ctx.stroke();
  for (let step = -9; step <= 9; step++) {
    const a = step * Math.PI / 36;
    const mark = step % 3 === 0;
    ctx.lineWidth = mark ? 1.7 : 0.9;
    const inner = mark ? 53 : 58;
    ctx.beginPath();
    ctx.moveTo(-25 + Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(-25 + Math.cos(a) * 62, Math.sin(a) * 62);
    ctx.stroke();
  }
  ctx.restore();

  const scale = ctx.canvas.width / BOARD_WIDTH;
  ctx.shadowColor = '#41261544';
  ctx.shadowBlur = 7 * scale;
  ctx.shadowOffsetY = 4 * scale;
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fillStyle = '#faf7f0';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  if (rotating) {
    ctx.fillStyle = '#355e5f';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(part.angle * 180 / Math.PI) % 360 + '°', 0, 0);
  } else {
    ctx.strokeStyle = '#507b7d';
    ctx.lineWidth = 2.4;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0.14, 1.86 * Math.PI);
    ctx.moveTo(9, -9);
    ctx.lineTo(9, -3.8);
    ctx.lineTo(3.8, -3.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOverlapWarning(
  ctx: CanvasRenderingContext2D,
  part: RuntimePartState,
  hit: Point
): void {
  const dims = getPartDimensions(part.type, part.props);
  const pad = 8;

  ctx.save();
  ctx.translate(part.x, part.y);
  ctx.rotate(part.angle);
  ctx.fillStyle = 'rgba(232, 92, 74, 0.16)';
  ctx.strokeStyle = '#E05A47';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.roundRect(
    -dims.width / 2 - pad,
    -dims.height / 2 - pad,
    dims.width + pad * 2,
    dims.height + pad * 2,
    6
  );
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Crisp coral circular X badge at intersection (Pass 3C)
  ctx.save();
  ctx.shadowColor = 'rgba(180, 48, 34, 0.35)';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(hit.x, hit.y, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#E25D4B';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hit.x - 4.5, hit.y - 4.5);
  ctx.lineTo(hit.x + 4.5, hit.y + 4.5);
  ctx.moveTo(hit.x + 4.5, hit.y - 4.5);
  ctx.lineTo(hit.x - 4.5, hit.y + 4.5);
  ctx.stroke();
  ctx.restore();
}

function drawLinkDraftOverlay(
  ctx: CanvasRenderingContext2D,
  draft: NonNullable<RenderSceneOptions['linkDraft']>,
  partMap: Map<string, RuntimePartState>
): void {
  const fromPart = partMap.get(draft.fromId);
  if (!fromPart) return;
  const start = getLinkPortPos(fromPart, draft.type, draft.fromSide);

  ctx.save();
  function ring(p: Point, guide = false) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, guide ? 24 : 14, 0, Math.PI * 2);
    ctx.fillStyle = guide ? '#d5953126' : '#4f7e8438';
    ctx.fill();
    ctx.strokeStyle = guide ? '#c58323' : '#3B8A80';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  for (const tid of draft.validTargetIds) {
    const target = partMap.get(tid);
    if (!target) continue;
    if (target.type === 'seesaw') {
      for (const side of [-1, 1] as const) {
        if (!draft.fixed.some(l => occupies(l, target, side))) ring(getLinkPortPos(target, draft.type, side));
      }
    } else ring(getLinkPortPos(target, draft.type));
  }
  if (draft.type === 'rope') {
    ring(start);
    for (const p of partMap.values()) {
      if (p.type === 'pulley' && p !== fromPart) ring(p, true);
    }
  }

  // Active rubber-band link preview curve
  ctx.strokeStyle =
    draft.type === 'power' ? '#ca8424' : draft.type === 'belt' ? '#2F3439' : draft.type === 'rope' ? '#B89B74' : '#3B8A80';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  for (const id of draft.viaIds) {
    const wheel = partMap.get(id);
    if (wheel) ctx.lineTo(wheel.x, wheel.y);
  }
  ctx.lineTo(draft.cursorX, draft.cursorY);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [i, id] of draft.viaIds.entries()) {
    const wheel = partMap.get(id);
    if (!wheel) continue;
    ctx.beginPath();
    ctx.arc(wheel.x, wheel.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#795026';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffe4a5';
    ctx.stroke();
    ctx.fillStyle = '#fff8e6';
    ctx.font = 'bold 16px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), wheel.x, wheel.y);
  }
  ctx.restore();
}

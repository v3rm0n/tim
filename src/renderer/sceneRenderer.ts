import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  FRAME_THICKNESS,
  GhostTrail,
  LaserSegment,
  Objective,
  PartInstance,
  PartLink,
  Point,
  RuntimePartState,
} from '../types/game';
import { interfaceColors } from '../interfaceColors';
import type { BoardInteraction, LinkDraft } from '../engine/boardInteraction';
import { connectorPoint, editFrame, type Connector, type Lead, type Ports, type PortsFor } from '../engine/connectors';
import { drawBelt } from './belt';
import { drawLightHighlights, drawLightShafts } from './beams';
import { drawCable } from './cable';
import { beltLoop, cableCurve, cablePath, shaft } from './linkGeometry';
import { drawRunner } from './gerbil';
import { drawJackTop } from './jackBox';
import { drawSockets } from './power';
import { drawBalloonBurst, drawExit } from './sparks';
import { getLinkPortPos, hitTestPart } from '../engine/geometry';
import { unconnectedPowerLoads } from '../engine/drives';
import { wireResponse } from '../engine/wireControl';
import { getPartDimensions, PART_CATALOG, PUNCH_REACH } from '../engine/partCatalog';
import { getPegboardBackdrop, type WorkshopBackdrop } from './boardBackdrop';
import { Celebration, drawCelebration } from './celebration';
import { hasRopeKnot, linkTargets, routeIds } from '../engine/linkTargets';
import type { CordView } from '../engine/tethers';
import { drawRope } from './rope';
import { drawBucketFront, drawPart } from './partRenderer';
import { drawMounts } from './mounts';
import { trailStyle } from './trails';

export interface RenderSceneOptions {
  background?: WorkshopBackdrop;
  parts: RuntimePartState[];
  links: PartLink[];
  portsFor: PortsFor;
  ropes?: ReadonlyMap<string, CordView>;
  lasers: LaserSegment[];
  objectives?: Objective[];
  hintPlacement?: PartInstance;
  ghostTrails: GhostTrail[];
  showBallTrails: boolean;
  celebration: Celebration | null;
  mode: 'build' | 'play';
  selectedId: string | null;
  hoveredPort?: Connector;
  selectedLinkId?: string;
  linkPaths?: Map<string, Path2D>;
  draggingId: string | null;
  rotating: boolean;
  overlapPoint: Point | null;
  connectionHints: boolean;
  linkStart?: Extract<BoardInteraction, { kind: 'linkStart' }>;
  linkDraft: LinkDraft | null;
  timeSec: number;
}

export function renderScene(ctx: CanvasRenderingContext2D, opts: RenderSceneOptions): void {
  const {
    parts,
    links,
    portsFor,
    lasers,
    ghostTrails,
    celebration,
    mode,
    selectedId,
    draggingId,
    overlapPoint,
    linkDraft,
    timeSec,
  } = opts;

  const partMap = new Map<string, RuntimePartState>();
  const grid = opts.background?.mounts;
  for (const p of parts) partMap.set(p.id, p);

  // Normally the wood shows through from the shared frame. Zoom and the
  // touch loupe sample the playfield itself, so include its registered crop.
  if (opts.background) {
    if (ctx.canvas.dataset.zoomed === 'true' || opts.draggingId || opts.rotating) {
      const { canvas, x, y, width, height } = opts.background;
      ctx.drawImage(canvas, x, y, width, height, 0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    } else {
      ctx.clearRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    }
  } else {
    const backdrop = getPegboardBackdrop(ctx.canvas.width, ctx.canvas.height);
    ctx.drawImage(backdrop, 0, 0, BOARD_WIDTH, BOARD_HEIGHT);
  }
  for (const goal of opts.objectives ?? []) {
    if (goal.kind !== 'exit') continue;
    for (const id of goal.targets) {
      const target = partMap.get(id);
      if (target) drawExit(ctx, target, goal.edge);
    }
  }

  // 2. Last-run ghost trails
  if (ghostTrails.length > 0 && mode === 'build') {
    ctx.save();
    for (const trail of ghostTrails) {
      if (!opts.showBallTrails && (trail.type === 'rubber_ball' || trail.type === 'steel_ball')) continue;
      if (trail.points.length < 2) continue;
      ctx.strokeStyle = trail.type === 'steel_ball' ? trailStyle.steel : 'rgba(224, 109, 86, 0.72)';
      ctx.lineWidth = trailStyle.width;
      ctx.lineCap = trailStyle.cap;
      ctx.setLineDash(trailStyle.dash);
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
      ctx.fillStyle = ctx.strokeStyle;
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
    if (p.id !== draggingId) drawPart(ctx, p, { pass: 'cast', grid });
  }
  drawLightShafts(ctx, lasers, timeSec);
  ctx.restore();

  // 3. Hang the twine and cast shadows from cables and drive belts.
  const blades = mode === 'build' ? parts.filter(p => p.type === 'scissors') : [];
  opts.linkPaths?.clear();
  const { belts, cables, fittings, signals, powerLeads } = drawLinks(ctx, links, partMap, timeSec, opts.ropes, blades,
    mode === 'build' ? opts.linkPaths : undefined);

  // 4. Force field visualizations (fan airflow ribbons & magnet concentric pull arcs)
  drawForceFields(ctx, parts, timeSec, mode);

  // 5. Keep moving objects in front of the hardware but behind the basket mesh.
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
    } else if (signals.has(p.id) || powerLeads.has(p.id)) {
      // A plugged-in lead drapes over its housing and mounting pegs,
      // but still runs behind unrelated scenery and moving objects.
      drawPart(ctx, p, { pass: 'surface', grid });
    } else {
      bgParts.push(p);
    }
  }

  for (const cable of cables) cable.draw();
  for (const p of bgParts) drawPart(ctx, p, { pass: 'surface', grid, deferBeltForeground: true });
  // Drive belts wrap the front of the hubs. Twine and signal wires run behind.
  for (const draw of belts) draw();
  // The belt runs behind the runner and the jack, even on a vertical drive.
  for (const p of bgParts) {
    if (p.type !== 'gerbil' && p.type !== 'jack_box') continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.type === 'gerbil') drawRunner(ctx, p, 'surface', false, false);
    else drawJackTop(ctx, p, 'surface', false, false);
    ctx.restore();
  }
  for (const draw of fittings) draw();
  for (const p of frontOverlayParts) drawMounts(ctx, p, false, 'surface', grid);
  for (const p of fgParts) drawPart(ctx, p, { pass: 'surface', grid });
  for (const p of bgParts) {
    if (p.type === 'bucket') drawBucketFront(ctx, p);
  }
  for (const p of frontOverlayParts) drawPart(ctx, p, { pass: 'surface', skipMounts: true });

  // The beam stays visible on the glass even while a mirror is being positioned.
  const draggingOptics = draggedPart && ['mirror', 'laser', 'flashlight', 'bulb', 'solar_panel', 'magnifier'].includes(draggedPart.type);
  if (draggedPart && draggingOptics) drawPart(ctx, draggedPart, { elevated: true, grid });
  drawLasers(ctx, lasers);
  drawLightHighlights(ctx, lasers, timeSec);
  for (const p of fgParts) if (p.popped) drawBalloonBurst(ctx, p);
  if (celebration) {
    const basket = frontOverlayParts.some(p => p.x === celebration.x && p.y === celebration.y);
    drawCelebration(ctx, celebration, basket);
  }

  if (draggedPart) {
    if (!draggingOptics) drawPart(ctx, draggedPart, { elevated: true, grid });
    if (overlapPoint) drawOverlapWarning(ctx, draggedPart, overlapPoint);
  }

  const powerWarnings = mode === 'play' && timeSec < 2.5
    ? new Set(unconnectedPowerLoads(parts, links).map(part => part.id)) : undefined;
  drawSockets(ctx, parts, mode === 'build', lasers, signals, powerLeads, portsFor, powerWarnings);
  for (const cable of cables) cable.seat?.();

  // Build-mode selection bounding box, 15° rotate dial, and drag-link UX (Pass 2B)
  if (mode === 'build') {
    if (opts.hintPlacement) drawHintPlacement(ctx, opts.hintPlacement);
    const line = opts.selectedLinkId && opts.linkPaths?.get(opts.selectedLinkId);
    if (line) {
      ctx.save();
      ctx.lineCap = ctx.lineJoin = 'round';
      const power = links.find(l => l.id === opts.selectedLinkId)?.type === 'power';
      ctx.strokeStyle = `${power ? interfaceColors.power : interfaceColors.tealDark}66`;
      ctx.lineWidth = 14;
      ctx.stroke(line);
      ctx.strokeStyle = power ? '#fff1c8' : '#e2fff9';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      ctx.stroke(line);
      ctx.restore();
    }
    if (selectedId && !draggingId && !linkDraft) {
      const sel = partMap.get(selectedId);
      if (sel) {
        if (sel.type === 'spring' || sel.type === 'trampoline') drawLaunchDirection(ctx, sel);
        drawSelectionOverlay(ctx, sel, opts.rotating, links, portsFor(sel));
      }
    }
    if (linkDraft) {
      drawLinkDraftOverlay(ctx, linkDraft, partMap, links, opts.connectionHints);
    } else if (opts.linkStart && opts.connectionHints) {
      ctx.save();
      const { type, starts } = opts.linkStart;
      for (const { port } of starts) {
        if (type === 'power' || type === 'wire') portRing(ctx, port, type);
        else knotRing(ctx, port);
      }
      ctx.restore();
    } else if (opts.hoveredPort) {
      const { part, type } = opts.hoveredPort;
      const current = partMap.get(part.id);
      if (current && portsFor(current)[type]) portRing(ctx, connectorPoint(current, type, links), type);
    }
  }
}

function drawLaunchDirection(ctx: CanvasRenderingContext2D, part: PartInstance) {
  const { height } = getPartDimensions(part.type, part.props);
  const start = -height / 2 - 7;
  const tip = start - 46;
  ctx.save();
  ctx.translate(part.x, part.y);
  // Both pads add velocity along their upward normal in the simulation.
  ctx.rotate(part.angle);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, start);
  ctx.lineTo(0, tip);
  ctx.moveTo(-9, tip + 11);
  ctx.lineTo(0, tip);
  ctx.lineTo(9, tip + 11);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#fffdf5';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = interfaceColors.tealDark;
  ctx.stroke();
  ctx.restore();
}

function drawHintPlacement(ctx: CanvasRenderingContext2D, part: PartInstance) {
  const { width, height, radius } = getPartDimensions(part.type, part.props);
  ctx.save();
  ctx.translate(part.x, part.y);
  ctx.rotate(part.angle);
  ctx.beginPath();
  if (radius) ctx.arc(0, 0, radius + 5, 0, Math.PI * 2);
  else ctx.roundRect(-width / 2 - 5, -height / 2 - 5, width + 10, height + 10, 5);
  ctx.fillStyle = `${interfaceColors.teal}30`;
  ctx.fill();
  ctx.strokeStyle = '#fffdf5';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = interfaceColors.tealDark;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 5]);
  ctx.stroke();
  ctx.restore();
}

function drawLinks(
  ctx: CanvasRenderingContext2D,
  links: PartLink[],
  partMap: Map<string, RuntimePartState>,
  timeSec: number,
  ropes?: ReadonlyMap<string, CordView>,
  blades?: RuntimePartState[],
  paths?: Map<string, Path2D>
) {
  const belts: (() => void)[] = [];
  const fittings: (() => void)[] = [];
  const signals = new Map<string, boolean>();
  const powerLeads = new Set<string>();
  const cables: ReturnType<typeof drawCable>[] = [];
  for (const link of links) {
    const a = partMap.get(link.fromId);
    const b = partMap.get(link.toId);
    if (!a || !b) continue;

    // Keep the exact painted curves for hit testing, including bends around
    // pulleys, both runs of a belt and the roller selected by its driver.
    let surface;
    if (link.type === 'belt') {
      surface = drawBelt(ctx, shaft(a), shaft(b), a.spinAngle ?? 0);
      if (surface) belts.push(surface.draw);
    } else if (link.type === 'rope') {
      if (!hasRopeKnot(a) || !hasRopeKnot(b)) continue;
      const guides = routeIds(link).map(id => partMap.get(id)).filter((p): p is RuntimePartState => p?.type === 'pulley');
      const cord = ropes?.get(link.id);
      if (!cord && (a.popped || b.popped)) continue;
      surface = drawRope(ctx, a, b, guides, link, cord, blades);
      fittings.push(surface.draw);
    } else {
      surface = drawCable(ctx, link.type, a, b, timeSec, link.type === 'wire' && wireResponse(b, links) === 'off');
      cables.push(surface);
      if (link.type === 'wire') {
        // Several sources can share an input. An idle wire must never
        // paint over an active pilot light at the same socket.
        signals.set(a.id, !!a.triggered);
        signals.set(b.id, !!a.triggered || !!signals.get(b.id));
      } else {
        powerLeads.add(a.id);
        powerLeads.add(b.id);
      }
    }
    if (surface) paths?.set(link.id, surface.path);
  }
  return { belts, cables, fittings, signals, powerLeads };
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
      ctx.translate(0, -24);
      const wind = ctx.createLinearGradient(30, 0, 174, 0);
      wind.addColorStop(0, '#ffffff00');
      wind.addColorStop(0.27, '#ffffffeb');
      wind.addColorStop(0.66, '#ffffffba');
      wind.addColorStop(1, '#ffffff00');
      ctx.strokeStyle = wind;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        const y = i * 15;
        const bend = Math.sin(spin / 6 + i * 2) * 7;
        const wisp = new Path2D();
        wisp.moveTo(30, y);
        wisp.bezierCurveTo(70, y + bend, 78, y - bend, 107, y * 1.4);
        wisp.quadraticCurveTo(136, y * 1.85 + bend, 174, y * 1.8);
        ctx.lineWidth = 9;
        ctx.globalAlpha = 0.2;
        ctx.stroke(wisp);
        // A narrow moving glint runs along one edge of each translucent wisp.
        ctx.save();
        ctx.translate(0, -1.6);
        ctx.lineWidth = 2.8;
        ctx.globalAlpha = 0.68;
        ctx.stroke(wisp);
        ctx.setLineDash([19, 84]);
        ctx.lineDashOffset = -spin * 5 + i * 42;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.92;
        ctx.stroke(wisp);
        ctx.restore();
      }
      ctx.fillStyle = '#fffefa';
      for (let i = 0; i < 10; i++) {
        const t = (spin / 19 + i * .381) % 1;
        ctx.globalAlpha = Math.sin(t * Math.PI) * .85;
        ctx.beginPath();
        ctx.arc(33 + 117 * t, (23 + t * 16) * Math.sin(i * 2.3 + t), i % 3 ? 1 : 1.55, 0, 2 * Math.PI);
        ctx.fill();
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
  lasers = lasers.filter(s => s.source === 'laser' && !s.lens);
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
  stroke(19, '#ff66340b');
  stroke(13, '#ff663418');
  stroke(8, '#ff63322b');
  stroke(5, '#ff55324d');
  stroke(3.6, '#f37255');
  stroke(1.65, '#fff3d4');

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

function drawSelectionOverlay(ctx: CanvasRenderingContext2D, part: RuntimePartState, rotating: boolean, links: PartLink[],
  ports: Ports): void {
  const { left, right, top, bottom, handle, side } = editFrame(part, links, ports);
  ctx.save();
  ctx.translate(part.x, part.y);
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = part.locked ? interfaceColors.locked : interfaceColors.tealDark;
  ctx.strokeRect(left, top, right - left, bottom - top);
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
    ctx.fillStyle = `${interfaceColors.terracotta}1a`;
    ctx.fill();
    ctx.strokeStyle = interfaceColors.danger;
    ctx.stroke();
    ctx.restore();
  }

  ctx.setLineDash([]);
  ctx.fillStyle = '#fffdf6';
  for (const x of [left, right]) {
    for (const y of [top, bottom]) {
      ctx.fillRect(x - 4.5, y - 4.5, 9, 9);
      ctx.strokeRect(x - 4.5, y - 4.5, 9, 9);
    }
  }
  ctx.restore();

  if (!PART_CATALOG[part.type].rotatable) return;
  ctx.save();
  ctx.translate(handle.x, handle.y);
  ctx.save();
  ctx.scale(side, 1);
  // A fixed-radius scale keeps the 15° divisions readable even on short parts.
  ctx.strokeStyle = interfaceColors.tealDark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-25, 0, 62, -Math.PI / 4, Math.PI / 4);
  ctx.stroke();
  for (let step = -9; step <= 9; step++) {
    const a = step * Math.PI / 36;
    const mark = step % 3 === 0;
    ctx.lineWidth = mark ? 1.6 : 0.8;
    const inner = step === 0 ? 44 : mark ? 54 : 58;
    const outer = step === 0 ? 70 : Math.abs(step) === 9 ? 65 : 62;
    ctx.beginPath();
    ctx.moveTo(-25 + Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(-25 + Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.stroke();
  }
  ctx.restore();

  const scale = ctx.canvas.width / BOARD_WIDTH;
  ctx.shadowColor = '#41261544';
  ctx.shadowBlur = 7 * scale;
  ctx.shadowOffsetY = 4 * scale;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  const glass = ctx.createLinearGradient(-12, -16, 12, 16);
  glass.addColorStop(0, '#fffdf8');
  glass.addColorStop(1, '#eeeae2');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  if (rotating) {
    ctx.fillStyle = interfaceColors.tealDark;
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(part.angle * 180 / Math.PI) % 360 + '°', 0, 0);
  } else {
    ctx.strokeStyle = interfaceColors.tealDark;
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
  ctx.fillStyle = `${interfaceColors.terracotta}29`;
  ctx.strokeStyle = interfaceColors.terracotta;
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
  ctx.shadowColor = `${interfaceColors.danger}59`;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(hit.x, hit.y, 13, 0, Math.PI * 2);
  ctx.fillStyle = interfaceColors.terracotta;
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

function portRing(ctx: CanvasRenderingContext2D, port: Point, type: Lead, focus = false) {
  const power = type === 'power';
  const radius = (power ? 18 : 15) + (focus ? 2 : 0);
  const halo = ctx.createRadialGradient(port.x, port.y, radius - 5, port.x, port.y, radius + 12);
  halo.addColorStop(0, '#fffaee00');
  halo.addColorStop(0.35, power ? '#ffd06dea' : '#79f8dfde');
  halo.addColorStop(1, power ? '#ffc25e00' : '#6de9d500');
  ctx.save();
  ctx.fillStyle = halo;
  ctx.fillRect(port.x - 34, port.y - 34, 68, 68);
  ctx.beginPath();
  ctx.arc(port.x, port.y, radius, 0, Math.PI * 2);
  ctx.lineWidth = focus ? 5 : 4;
  ctx.strokeStyle = power ? '#bc701f' : '#337976';
  ctx.stroke();
  ctx.lineWidth = focus ? 3.2 : 2;
  ctx.strokeStyle = power ? '#fff8d9' : '#e1fff7';
  ctx.stroke();
  ctx.restore();
}

function knotRing(ctx: CanvasRenderingContext2D, p: Point, guide = false, focus = false) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, guide ? 24 : focus ? 11 : 14, 0, Math.PI * 2);
  ctx.fillStyle = `${guide ? interfaceColors.brass : interfaceColors.tealDark}36`;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fffaf0db';
  ctx.stroke();
  ctx.strokeStyle = guide ? interfaceColors.power : interfaceColors.tealDark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawLinkDraftOverlay(
  ctx: CanvasRenderingContext2D,
  draft: NonNullable<RenderSceneOptions['linkDraft']>,
  partMap: Map<string, RuntimePartState>,
  links: PartLink[],
  connectionHints: boolean
): void {
  const fromPart = partMap.get(draft.fromId);
  if (!fromPart) return;
  const start = draft.type === 'wire' || draft.type === 'power' ? connectorPoint(fromPart, draft.type, links)
    : getLinkPortPos(fromPart, draft.type, draft.fromSide);

  const cursor = { x: draft.cursorX, y: draft.cursorY };
  const accent = draft.type === 'power' ? interfaceColors.power : interfaceColors.tealDark;
  ctx.save();
  const removals: Point[] = [];
  function ring(p: Point, guide = false, focus = false) {
    if (draft.type === 'wire' || draft.type === 'power') return portRing(ctx, p, draft.type, focus);
    knotRing(ctx, p, guide, focus);
  }

  // Match the frontmost eligible hit used on pointer down.
  let hover: RuntimePartState | undefined;
  for (const { part, port, remove } of linkTargets(draft, fromPart, partMap.values(), links)) {
    const hit = draft.type === 'belt' ? hitTestPart(cursor.x, cursor.y, part, 14) : draft.hoverId === part.id;
    if (hit) hover = part;
    if (remove) removals.push(port);
    else if (connectionHints) ring(port, false, hit);
  }

  let path: Path2D;
  if (draft.type === 'rope') {
    path = new Path2D();
    ring(start);
    if (connectionHints) {
      for (const p of partMap.values()) {
        if (p.type === 'pulley' && p !== fromPart) ring(p, true);
      }
    }
    path.moveTo(start.x, start.y);
    for (const id of draft.viaIds) {
      const wheel = partMap.get(id);
      if (wheel) path.lineTo(wheel.x, wheel.y);
    }
    path.lineTo(cursor.x, cursor.y);
  } else if (draft.type === 'belt') {
    const end = hover ? shaft(hover) : { ...cursor, radius: 7 };
    const startPart = fromPart.type === 'conveyor' && hover ? { ...fromPart, flipped: hover.flipped } : fromPart;
    path = beltLoop(shaft(startPart), end)?.path ?? new Path2D();
  } else {
    const end = hover ? connectorPoint(hover, draft.type, links) : cursor;
    path = cablePath(cableCurve(start, end, fromPart, hover));
    ring(start, false, true);
    // Keep dashes outside both fittings, including the projecting prongs.
    const gap = draft.type === 'power' ? 23 : 20;
    ctx.beginPath();
    ctx.rect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    for (const p of hover ? [start, end] : [start]) {
      ctx.moveTo(p.x + gap, p.y);
      ctx.arc(p.x, p.y, gap, 0, Math.PI * 2);
    }
    ctx.clip('evenodd');
  }
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.setLineDash([6, 8]);
  const wireTarget = PART_CATALOG[fromPart.type].wireSource ? hover : fromPart;
  const switchesOff = draft.type === 'wire' && wireTarget && wireResponse(wireTarget, links) === 'off';
  ctx.strokeStyle = draft.type === 'belt' ? '#3d3c3a' : draft.type === 'rope' ? '#aa8454'
    : switchesOff ? interfaceColors.danger : accent;
  ctx.stroke(path);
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

  // Draw above the preview and outside the socket clip, including on touch.
  ctx.save();
  for (const p of removals) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = interfaceColors.danger;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#fffaf0';
    ctx.stroke();
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(p.x - 7, p.y - 2, 14, 4);
  }
  ctx.restore();
}

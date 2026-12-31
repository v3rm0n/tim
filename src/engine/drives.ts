import { PartInstance, PartLink, Point, RuntimePartState } from '../types/game';
import { computeLasers } from './laser';
import { isSupply } from './partCatalog';
import { poweredWithSignal } from './wireControl';

export const SHAFT_SPEED = 4.5;
export const GEAR_TEETH = 16;
export const GEAR_PITCH = 80;

function powerSources<T extends PartInstance>(parts: T[], links: PartLink[]) {
  const sources = new Map(parts.filter(part => isSupply(part.type)).map(part => [part.id, part]));
  return new Map(links.filter(link => link.type === 'power').map(link => [link.toId, sources.get(link.fromId)]));
}

export function unconnectedPowerLoads<T extends PartInstance>(parts: T[], links: PartLink[]) {
  const sources = powerSources(parts, links);
  return parts.filter(part => part.props?.requiresPower && !sources.get(part.id));
}

export function airflow(fan: RuntimePartState, point: Point) {
  const sign = fan.flipped ? -1 : 1;
  const x = Math.cos(fan.angle) * sign, y = Math.sin(fan.angle) * sign;
  const dx = point.x - fan.x, dy = point.y - fan.y;
  const along = dx * x + dy * y;
  const across = Math.abs(-dx * y + dy * x);
  const width = 54 + along * 0.14;
  if (fan.type === 'bellows') {
    const reach = along - 60;
    if (reach < 0 || reach > 280 || across > 27 + reach * 0.22) return 0;
    return (1 - reach / 340) * (1 - 0.5 * across / (27 + reach * 0.22)) * (fan.props?.power ?? 1);
  }
  if (along < 12 || along > 330 || across > width) return 0;
  return (1 - along / 330) * (1 - 0.45 * (across / width)) * (fan.props?.power ?? 1);
}

export function mesh(a: Point, b: Point) {
  return Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - GEAR_PITCH) <= 5;
}

// All input switches have settled before this pass. Traversal starts at
// each shaft group, so a belt can be added before or after either endpoint.
function resolveShafts(parts: RuntimePartState[], links: PartLink[], dt: number) {
  const fans = parts.filter(p => (p.type === 'fan' || p.type === 'bellows') && p.powered);
  const gears = parts.filter(p => p.type === 'gear');
  const inputs = new Map<string, RuntimePartState>();
  for (const link of links) {
    if (link.type !== 'belt') continue;
    const source = parts.find(p => p.id === link.fromId);
    if (source) inputs.set(link.toId, source);
  }
  for (const mill of parts) {
    if (mill.type !== 'windmill') continue;
    mill.powered = fans.some(f => airflow(f, mill) > 0);
  }

  const seen = new Set<RuntimePartState>();
  for (const root of gears) {
    if (seen.has(root)) continue;
    const train = new Map([[root, { sign: 1, offset: 0 }]]);
    let direction = 0, idleDirection = 0, jammed = false;
    for (const [gear, phase] of train) {
      seen.add(gear);
      const input = inputs.get(gear.id);
      if (input && (input.type === 'motor' || input.type === 'gerbil' || input.type === 'windmill')) {
        const drive = phase.sign * (input.flipped ? -1 : 1);
        // Keep the output belt on the same roller while waiting for a trigger.
        idleDirection ||= drive;
        if (input.powered) {
          if (direction && drive !== direction) jammed = true;
          direction = drive;
        }
      }
      for (const other of gears) {
        if (!mesh(gear, other)) continue;
        const neighbor = train.get(other);
        if (neighbor) {
          if (neighbor.sign === phase.sign) jammed = true;
          continue;
        }
        // A tooth at the line of centers must face a gap on its neighbor.
        const bearing = Math.atan2(other.y - gear.y, other.x - gear.x);
        train.set(other, {
          sign: -phase.sign,
          offset: (2 * bearing - phase.offset + Math.PI / GEAR_TEETH) % (2 * Math.PI),
        });
      }
    }
    if (jammed) direction = 0;
    const angle = (root.spinAngle ?? 0) + direction * dt * SHAFT_SPEED;
    for (const [gear, phase] of train) {
      gear.powered = direction !== 0;
      gear.flipped = (direction || idleDirection) * phase.sign < 0;
      gear.spinAngle = phase.sign * angle + phase.offset;
    }
  }

  for (const part of parts) {
    if (part.type === 'conveyor' || part.type === 'generator' || part.type === 'jack_box') {
      const driver = inputs.get(part.id);
      if (part.type !== 'conveyor' && !driver) part.powered = false;
      if (driver) {
        part.powered = !!driver.powered;
        part.flipped = driver.flipped;
      }
    }
    if (part.powered && ['motor', 'gerbil', 'windmill', 'conveyor', 'generator'].includes(part.type)) {
      const speed = part.type === 'conveyor' ? 6.5 : SHAFT_SPEED;
      part.spinAngle = (part.spinAngle ?? 0) + dt * speed * (part.flipped ? -1 : 1);
    }
  }
}

// Rebuild from unpowered sockets each tick. A fan driving its own generator
// through a windmill cannot start itself or keep running after an external puff.
export function resolveDrives(parts: RuntimePartState[], links: PartLink[], dt: number) {
  const supplies = powerSources(parts, links);
  const loads = parts.filter(p => p.props?.requiresPower || supplies.has(p.id)).map(load => {
    const source = supplies.get(load.id);
    const controls = links.filter(l => l.type === 'wire' && l.toId === load.id);
    const signal = controls.some(l => parts.some(p => p.id === l.fromId && p.triggered));
    const enabled = controls.length ? poweredWithSignal(load, signal) : (load.props?.initiallyPowered ?? true);
    load.powered = load.supplied = false;
    return { source, load, enabled };
  });
  const panels = parts.filter(p => p.type === 'solar_panel');
  // Resolve from cold loads so a laser cannot keep its own supply alive.
  function illuminate() {
    if (!panels.length) return;
    const { litSensorIds } = computeLasers(parts, false, links);
    for (const panel of panels) panel.powered = litSensorIds.has(panel.id);
  }
  for (let pass = 0; pass < loads.length; pass++) {
    illuminate();
    resolveShafts(parts, links, 0);
    let changed = false;
    for (const { source, load, enabled } of loads) {
      load.supplied = !!source?.powered;
      const on = load.supplied && enabled;
      if (on !== load.powered) changed = true;
      load.powered = on;
    }
    if (!changed) break;
  }
  illuminate();
  resolveShafts(parts, links, dt);
  for (const p of parts) {
    if ((p.type === 'fan' || p.type === 'bellows') && p.powered) p.spinAngle = (p.spinAngle ?? 0) + dt * 18;
  }
}

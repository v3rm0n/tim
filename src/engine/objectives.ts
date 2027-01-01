import { BOARD_HEIGHT, BOARD_WIDTH, BoardEdge, FRAME_THICKNESS, Objective, PartLink, RouteStep, RuntimePartState } from '../types/game';
import { getPartDimensions, PART_CATALOG } from './partCatalog';

// Only nominated movers can pass through their exit. All ordinary contacts
// still use Rapier's default groups, including the other three frame edges.
export const edgeBits: Record<BoardEdge, number> = { top: 2, right: 4, bottom: 8, left: 16 };

export function beyondEdge(p: RuntimePartState, edge: BoardEdge) {
  const { width, height, radius } = getPartDimensions(p.type, p.props);
  const c = Math.abs(Math.cos(p.angle)), s = Math.abs(Math.sin(p.angle));
  const halfX = radius ?? (width * c + height * s) / 2;
  const halfY = radius ?? (height * c + width * s) / 2;
  switch (edge) {
    case 'top': return p.y + halfY < FRAME_THICKNESS;
    case 'bottom': return p.y - halfY > BOARD_HEIGHT - FRAME_THICKNESS;
    case 'left': return p.x + halfX < FRAME_THICKNESS;
    case 'right': return p.x - halfX > BOARD_WIDTH - FRAME_THICKNESS;
  }
}

function matches(rule: Exclude<Objective, { kind: 'route' | 'drive' }>, p: RuntimePartState): boolean {
  switch (rule.kind) {
    case 'lit': return p.type === 'candle' && !!p.powered;
    case 'out': return p.type === 'candle' && !p.powered;
    case 'popped': return p.type === 'balloon' && !!p.popped;
    case 'intact': return !p.popped && !p.broken && !p.spent;
    case 'released': return !!p.released;
    case 'launched': return p.type === 'rocket' && !!p.triggered;
    case 'broken': return p.type === 'brick_wall' && !!p.broken;
    case 'filled': return p.type === 'basket' && !!p.goalTriggered;
    case 'rung': return p.type === 'bell' && !!p.goalTriggered;
    case 'powered': return !!p.powered;
    case 'triggered': return !!p.triggered;
    case 'exit': return p.exited === rule.edge;
  }
}

export function lostPartMessage(part: RuntimePartState) {
  const name = PART_CATALOG[part.type].name.toLowerCase();
  if (part.exited) return `A required ${name} left the board.`;
  if (part.popped) return `A required ${name} popped.`;
  if (part.broken || part.spent) return `A required ${name} was destroyed.`;
}

export function lostGoalMover(goal: RuntimePartState, parts: readonly RuntimePartState[]) {
  const type = goal.props?.acceptBall;
  if (!type || type === 'any' || goal.goalTriggered) return;
  const movers = parts.filter(part => part.type === type);
  const loss = movers[0] && lostPartMessage(movers[0]);
  return loss && movers.every(lostPartMessage) ? loss : undefined;
}

export class ObjectiveTracker {
  readonly exits = new Map<string, BoardEdge>();
  private routes = new Map<Extract<Objective, { kind: 'route' }>, Map<string, Set<string>>>();
  private elapsed: number[];
  private counts: number[];
  failure?: string;
  satisfied = 0;

  constructor(private rules: Objective[], private links: PartLink[] = []) {
    this.elapsed = rules.map(() => 0);
    this.counts = rules.map(() => 0);
    for (const rule of rules) {
      if (rule.kind === 'exit') for (const id of rule.targets) this.exits.set(id, rule.edge);
      if (rule.kind === 'route') this.routes.set(rule, new Map());
    }
  }

  watches(step: RouteStep) {
    for (const rule of this.routes.keys()) if (rule.targets.includes(step)) return true;
    return false;
  }

  // Keep the history per mover. A rolling contact lasts several ticks, and
  // bouncing back onto the same plank must not count as a second crossing.
  visit(mover: RuntimePartState, step: RouteStep, guideId: string) {
    for (const [rule, movers] of this.routes) {
      if (rule.mover !== mover.type) continue;
      const visited = movers.get(mover.id);
      if (rule.targets[visited?.size ?? 0] !== step) continue;
      if (visited) visited.add(guideId);
      else movers.set(mover.id, new Set([guideId]));
    }
  }

  /** Evaluate after every hazard and trigger, including simultaneous losses. */
  step(parts: ReadonlyMap<string, RuntimePartState>, dt: number) {
    let finish: RuntimePartState | undefined;
    this.satisfied = 0;
    this.rules.forEach((rule, index) => {
      let count = 0;
      if (rule.kind === 'route') {
        for (const [id, visited] of this.routes.get(rule)!) {
          if (visited.size > count) {
            count = visited.size;
            finish = parts.get(id);
          }
        }
      } else if (rule.kind === 'drive') {
        for (const type of rule.targets) {
          const belt = this.links.find(link => {
            if (link.type !== 'belt') return false;
            const driver = parts.get(link.fromId), target = parts.get(link.toId);
            return driver?.type === rule.driver && driver.powered && target?.type === type && target.powered;
          });
          if (!belt) continue;
          count++;
          finish = parts.get(belt.toId);
        }
      } else {
        for (const id of rule.targets) {
          const part = parts.get(id);
          if (!part || !matches(rule, part)) continue;
          count++;
          if (rule.kind !== 'intact' || rule.holdFor) finish = part;
        }
      }
      this.counts[index] = count;
      const all = count > 0 && count === rule.targets.length;
      if (rule.kind === 'intact' && !all) {
        this.failure = rule.targets.some(id => parts.get(id)?.popped) ? 'A protected balloon popped.' : 'A protected part broke.';
      }
      this.elapsed[index] = all ? this.elapsed[index] + dt : 0;
      if (all && this.elapsed[index] + 1e-8 >= (rule.holdFor ?? 0)) this.satisfied++;
    });
    return this.satisfied === this.rules.length && !this.failure ? finish : undefined;
  }

  get status(): string {
    return this.rules.map(({ label, targets, holdFor }, i) => {
      const count = `${label} ${this.counts[i]}/${targets.length}`;
      if (!holdFor) return count;
      const seconds = Math.min(holdFor, Math.floor((this.elapsed[i] + 1e-8) * 10) / 10);
      return `${count} · ${seconds.toFixed(1)}/${holdFor} s`;
    }).join(' · ');
  }

  get holding(): boolean {
    return this.rules.some((rule, i) => this.elapsed[i] > 0 && this.elapsed[i] < (rule.holdFor ?? 0));
  }

  findImpossibleTarget(parts: ReadonlyMap<string, RuntimePartState>): string | undefined {
    for (const rule of this.rules) {
      if (rule.kind === 'route' || rule.kind === 'drive') continue;
      for (const id of rule.targets) {
        const part = parts.get(id);
        if (!part || matches(rule, part)) continue;
        const loss = lostPartMessage(part);
        if (loss) return loss;
        if (rule.kind === 'rung' || rule.kind === 'filled') {
          const moverLoss = lostGoalMover(part, [...parts.values()]);
          if (moverLoss) return moverLoss;
        }
      }
    }
  }
}

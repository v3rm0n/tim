import { getSprite } from '../renderer/spriteAtlas';
import type { PartInstance } from '../types/game';
import { circle } from './collider';
import type { PartModule } from './definition';

export function isStrikeOnlyBell(part: Pick<PartInstance, 'type' | 'props'>): boolean {
  const target = part.props?.acceptBall;
  return part.type === 'bell' && target !== undefined && target !== 'any';
}

export const bell: PartModule<'bell'> = {
  spec: {
    type: 'bell', name: 'Bell', width: 56, height: 56, shape: 'circle', radius: 26,
    rotatable: false, flippable: false, snapDegrees: 15, wireTarget: true, ropeNode: true,
    description: 'Strike with a ball, domino or balloon to ring the bell.',
    signalTip: 'A wire signal can also ring it.',
  },
  category: 'goals',
  trayIndex: 1,
  collider: () => circle(22),
  restitution: 0.5,
  sensor: solid => solid.kind === 'circle' ? circle(solid.radius + 8) : undefined,
  punchTarget: true,
  ports: {
    rope: part => ({ x: part.x, y: part.y - 24 }),
    wire: part => ({ x: part.x + 33 * Math.cos(part.angle), y: part.y + 33 * Math.sin(part.angle) }),
  },
  afterStep(part, { punched, contacts, markGoal }) {
    if (part.goalTriggered || part.props?.requiresPull) return;
    const accept = part.props?.acceptBall ?? 'any';
    if (accept === 'any' && punched) {
      markGoal();
      return;
    }
    for (const { mover, touches, overlapsSensor } of contacts) {
      if (accept !== 'any' && mover.type !== accept) continue;
      const round = mover.type === 'steel_ball' || mover.type === 'rubber_ball' || mover.type === 'balloon';
      if (round ? overlapsSensor() : touches()) {
        markGoal();
        return;
      }
    }
  },
  onWire(part, markGoal) {
    if (!part.goalTriggered) markGoal();
  },
  onPull(part, progress, markGoal) {
    if (!part.goalTriggered && !isStrikeOnlyBell(part) && progress >= 0.5) markGoal();
  },
  onGoal: part => { part.burstAge = 0; },
  draw({ ctx, part, size, details, sprite }) {
    const radius = size.radius ?? 26;
    const age = part.burstAge ?? 1;
    if (age < 1) {
      ctx.translate(0, radius - 2);
      ctx.rotate(Math.sin(35 * age) * 0.2 * (1 - age) ** 4);
      ctx.translate(0, 2 - radius);
    }
    const image = getSprite('bell');
    if (image) sprite(image, -radius - 3, -radius - 3, (radius + 3) * 2, (radius + 3) * 2);

    const target = part.props?.requiresPull ? 'bucket' : part.props?.acceptBall;
    const badge = details && target && target !== 'any' ? getSprite(target) : null;
    if (badge) {
      ctx.beginPath();
      ctx.arc(-4, -4, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#58432c';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#f2d394';
      ctx.stroke();
      ctx.drawImage(badge, -13, -13, 18, 18);
    }
  },
  drawMounts: (_size, { peg }) => peg(0, 10, 11, 'brass'),
};

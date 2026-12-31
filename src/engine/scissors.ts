import { RuntimePartState } from '../types/game';

// Match the red finger loops on the two blades, including the offset pivot.
export const bladeSpread = (progress = 0) => 0.34 - 0.27 * progress;

export function handlePosition(scissors: RuntimePartState, side: number) {
  const angle = scissors.angle + side * bladeSpread(scissors.animProgress);
  return {
    x: scissors.x - 5 * Math.cos(scissors.angle) - 30 * Math.cos(angle) + side * 8 * Math.sin(angle),
    y: scissors.y - 5 * Math.sin(scissors.angle) - 30 * Math.sin(angle) - side * 8 * Math.cos(angle),
  };
}

export function bladeTip(scissors: RuntimePartState, side: number) {
  const angle = scissors.angle + side * bladeSpread(scissors.animProgress);
  return {
    x: scissors.x - 5 * Math.cos(scissors.angle) + 56 * Math.cos(angle) - Math.sin(angle),
    y: scissors.y - 5 * Math.sin(scissors.angle) + 56 * Math.sin(angle) + Math.cos(angle),
  };
}

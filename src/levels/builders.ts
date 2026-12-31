import { PartInstance, PartProps, PartType } from '../types/game';

export function part(id: string, type: PartType, x: number, y: number, props?: PartProps, degrees = 0): PartInstance {
  return { id, type, x, y, angle: degrees * Math.PI / 180, locked: true, flipped: false, props };
}
export const loose = (...args: Parameters<typeof part>) => ({ ...part(...args), locked: false });


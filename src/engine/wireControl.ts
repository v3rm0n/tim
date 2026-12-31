import type { PartInstance, PartLink, PartType } from '../types/game';

export function wireTogglesPower(type: PartType) {
  return type === 'motor' || type === 'fan' || type === 'magnet' || type === 'laser' ||
    type === 'flashlight' || type === 'conveyor';
}

export function poweredWithSignal(part: PartInstance, signal: boolean) {
  return signal !== !!part.props?.initiallyPowered;
}

export function initialPartPower(part: PartInstance, wired: boolean, beltDriven: boolean) {
  if (part.props?.initiallyPowered !== undefined) return part.props.initiallyPowered;
  if (part.type === 'conveyor') return !beltDriven && !wired && !!part.props?.selfPowered;
  return !wired && (part.type === 'candle' || (part.type !== 'flashlight' && wireTogglesPower(part.type)));
}

export function wireResponse(part: PartInstance, links: PartLink[]) {
  if (part.type === 'conveyor' && links.some(link => link.type === 'belt' && link.toId === part.id)) return 'belt';
  if (wireTogglesPower(part.type)) return part.props?.initiallyPowered ? 'off' : 'on';
  if (part.type === 'candle') return part.props?.initiallyPowered ? 'relight' : 'light';
  if (part.type === 'trapdoor') return 'open';
  if (part.type === 'bell') return 'ring';
}

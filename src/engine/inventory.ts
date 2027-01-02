import { isLinkType, type TrayItem } from '../types/game';
import { hasAdjustableLength } from './geometry';
import { TRAY_CATALOG } from './partCatalog';

// Two versions of a part (e.g. lit and unlit candles) can share a tray.
// A player can change the length without changing which stack it came from.
export function trayKey({ type, props }: Pick<TrayItem, 'type' | 'props'>) {
  if (isLinkType(type)) return type;
  const settings = { ...props };
  if (hasAdjustableLength(type)) delete settings.width;
  return type + JSON.stringify(settings, Object.keys(settings).sort());
}

export function trayName({ type, props }: Pick<TrayItem, 'type' | 'props'>) {
  return type === 'candle' && props?.initiallyPowered === false ? 'Unlit Candle' : TRAY_CATALOG[type].name;
}

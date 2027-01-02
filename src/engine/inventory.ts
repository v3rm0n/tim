import type { InventoryItem } from '../types/game';
import { hasAdjustableLength } from './geometry';
import { PART_CATALOG } from './partCatalog';

// Two versions of a part (e.g. lit and unlit candles) can share a tray.
// A player can change the length without changing which stack it came from.
export function trayKey({ type, props }: Pick<InventoryItem, 'type' | 'props'>) {
  const settings = { ...props };
  if (hasAdjustableLength(type)) delete settings.width;
  return type + JSON.stringify(settings, Object.keys(settings).sort());
}

export function trayName({ type, props }: Pick<InventoryItem, 'type' | 'props'>) {
  return type === 'candle' && props?.initiallyPowered === false ? 'Unlit Candle' : PART_CATALOG[type].name;
}

import { ALL_LEVELS } from './campaignLevels';

// Keep printed codes with the same puzzle even if the display order changes.
export const LEVEL_CODES: Readonly<Record<number, string>> = {
  1: 'RIVET', 2: 'BRASS', 3: 'SPOOL', 4: 'CRANK', 5: 'CHIME',
  6: 'ANVIL', 7: 'GAUGE', 8: 'LATHE', 9: 'DOWEL', 10: 'SHAFT',
  11: 'SPARK', 12: 'TONGS', 13: 'CLAMP', 14: 'SCREW', 15: 'WHEEL',
  16: 'TWINE', 17: 'SLOPE', 18: 'SPRIG', 19: 'RULER', 20: 'CHAIN',
  21: 'WEDGE', 22: 'HINGE', 23: 'CABLE', 24: 'CATCH', 25: 'PLUMB',
  26: 'RELAY', 27: 'KNOBS', 28: 'TORCH', 29: 'FLINT', 30: 'PINCH',
  31: 'GLIDE', 32: 'PIVOT', 33: 'LATCH', 34: 'BRAKE', 35: 'STEAM',
  36: 'ACORN', 37: 'COILS', 38: 'PUNCH', 39: 'PLUGS', 40: 'WHIRL',
  41: 'TIMER', 42: 'VALVE', 43: 'CHALK', 44: 'DIODE', 45: 'CRAFT',
  46: 'FRAME', 47: 'MATCH', 48: 'STEEL', 49: 'SMOKE', 50: 'ALLOY',
  51: 'TWIST', 52: 'GROVE', 53: 'SLING', 54: 'PIPES', 55: 'KITES',
  56: 'BIRCH', 57: 'GLOVE', 58: 'PRESS', 59: 'HANDS', 60: 'CROWN',
};

export const UNLOCK_ALL_CODE = 'IDDQD';

export function decodeLevelCode(input: string): number | 'all' | undefined {
  const code = input.trim().toUpperCase();
  if (code === UNLOCK_ALL_CODE) return 'all';
  return ALL_LEVELS.find(level => LEVEL_CODES[level.id] === code)?.id;
}

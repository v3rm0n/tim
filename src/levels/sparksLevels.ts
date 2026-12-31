import { LevelDefinition } from '../types/game';
import { loose, part } from './builders';

const unlit = { initiallyPowered: false };

export const SPARKS_LEVELS: LevelDefinition[] = [
  {
    id: 46, act: 9, title: 'IN FOCUS', subtitle: 'Light into heat', icon: 'magnifier',
    goalDescription: 'Light the candle with the flashlight and keep it lit for one second.',
    hint: 'Turn the dashed beam down with a mirror. Slide the glass along the beam until the focus meets the wick. Steel presses the gold button.',
    objectives: [{ kind: 'lit', label: 'Lit', targets: ['wax'], holdFor: 1 }],
    parts: [
      part('steel', 'steel_ball', 180, 130),
      part('lamp', 'flashlight', 200, 260),
      part('divider', 'plank', 540, 460, { width: 280 }, 90),
      part('wax', 'candle', 840, 560, unlit),
    ],
    links: [],
    inventory: [{ type: 'mirror', count: 1 }, { type: 'magnifier', count: 1 }],
    solutionParts: [loose('turn', 'mirror', 840, 260, undefined, 45), loose('glass', 'magnifier', 840, 380)],
  },
  {
    id: 47, act: 9, title: 'SKYWRITER', subtitle: 'Through the roof', icon: 'flashlight',
    goalDescription: 'Break the brick roof and send the rocket out through the top of the board.',
    hint: 'Catch steel on the gold button. Aim the flashlight across the upper gap and focus its light on the red end of the fuse.',
    objectives: [
      { kind: 'broken', label: 'Roof', targets: ['roof'] },
      { kind: 'exit', edge: 'top', label: 'Top exit', targets: ['ship'] },
    ],
    parts: [
      part('steel', 'steel_ball', 200, 140),
      part('divider', 'plank', 480, 520, { width: 220 }, 90),
      part('timer', 'fuse', 800, 440, { width: 280 }, 45),
      part('ship', 'rocket', 920, 500),
      part('roof', 'brick_wall', 920, 240),
    ],
    links: [],
    inventory: [{ type: 'flashlight', count: 1 }, { type: 'magnifier', count: 1 }],
    solutionParts: [loose('lamp', 'flashlight', 220, 340), loose('glass', 'magnifier', 560, 340)],
  },
  {
    id: 48, act: 9, title: 'AFTERBURN', subtitle: 'A moving flame', icon: 'rocket',
    goalDescription: 'Break both walls and leave both candles on the right burning.',
    hint: 'Turn the rocket sideways. Run a fuse up from the left candle to the red tail. The hot exhaust should skim both wicks.',
    objectives: [
      { kind: 'broken', label: 'Walls broken', targets: ['first', 'second'] },
      { kind: 'lit', label: 'Candles lit', targets: ['near', 'far'] },
    ],
    parts: [
      part('wax', 'candle', 260, 560),
      part('first', 'brick_wall', 580, 360, undefined, 90),
      part('near', 'candle', 720, 420, unlit),
      part('second', 'brick_wall', 880, 360, undefined, 90),
      part('far', 'candle', 1040, 420, unlit),
    ],
    links: [],
    inventory: [{ type: 'rocket', count: 1 }, { type: 'fuse', count: 1, props: { width: 200 } }],
    solutionParts: [
      loose('ship', 'rocket', 460, 360, undefined, 90),
      loose('timer', 'fuse', 340, 440, { width: 200 }, -45),
    ],
  },
  {
    id: 49, act: 9, title: 'BIRTHDAY SURPRISE', subtitle: 'Make a wish', icon: 'candle',
    goalDescription: 'Keep all three candles out for three seconds without popping either balloon.',
    hint: 'Tie each balloon to an eye hook below its knot. Aim one fan along the row of flames.',
    objectives: [
      { kind: 'out', label: 'Candles out', targets: ['one', 'two', 'three'], holdFor: 3 },
      { kind: 'intact', label: 'Balloons safe', targets: ['left', 'right'] },
    ],
    parts: [
      ...['one', 'two', 'three'].map((id, i) => part(id, 'candle', 520 + 120 * i, 340)),
      part('left', 'balloon', 460, 520), part('right', 'balloon', 840, 520),
      part('pin1', 'pin', 460, 420), part('pin2', 'pin', 840, 420),
    ],
    links: [],
    inventory: [{ type: 'fan', count: 1 }, { type: 'eye_hook', count: 2 }],
    solutionParts: [
      loose('breeze', 'fan', 460, 300),
      loose('hook1', 'eye_hook', 460, 600), loose('hook2', 'eye_hook', 840, 600),
    ],
    solutionLinks: [
      { id: 'tie1', type: 'rope', fromId: 'hook1', toId: 'left' },
      { id: 'tie2', type: 'rope', fromId: 'hook2', toId: 'right' },
    ],
  },
  {
    id: 50, act: 9, title: 'SMOKE SIGNALS', subtitle: 'Sparks & Smoke finale', icon: 'brick_wall',
    goalDescription: 'Launch both rockets, break both brick sections and pop both balloons.',
    hint: 'Bridge the flame to the first tail. Use the falling steel to switch on the flashlight. Turn its beam down and focus it on a second fuse.',
    objectives: [
      { kind: 'launched', label: 'Rockets', targets: ['one', 'two'] },
      { kind: 'broken', label: 'Walls', targets: ['shelf', 'roof'] },
      { kind: 'popped', label: 'Popped', targets: ['left', 'right'] },
    ],
    parts: [
      part('wax', 'candle', 120, 580),
      part('one', 'rocket', 320, 500),
      part('shelf', 'brick_wall', 360, 300),
      part('steel', 'steel_ball', 400, 220),
      part('button', 'switch', 400, 520),
      part('lamp', 'flashlight', 540, 240),
      part('two', 'rocket', 900, 500),
      part('roof', 'brick_wall', 900, 260),
      part('left', 'balloon', 860, 400), part('right', 'balloon', 940, 400),
      part('pin1', 'pin', 860, 140), part('pin2', 'pin', 940, 140),
    ],
    links: [],
    inventory: [{ type: 'fuse', count: 2, props: { width: 160 } }, { type: 'mirror', count: 1 }, { type: 'magnifier', count: 1 }],
    solutionParts: [
      loose('start', 'fuse', 220, 540, { width: 160 }),
      loose('turn', 'mirror', 720, 240, undefined, 45),
      loose('glass', 'magnifier', 720, 400),
      loose('end', 'fuse', 800, 540, { width: 160 }),
    ],
    solutionLinks: [{ id: 'signal', type: 'wire', fromId: 'button', toId: 'lamp' }],
  },
];

import { LevelDefinition } from '../types/game';
import { loose, part } from './builders';

export const POWER_LEVELS: LevelDefinition[] = [
  {
    id: 41, act: 8, title: 'FIRST LIGHT', subtitle: 'A belt and a power lead', icon: 'generator',
    goalDescription: 'Power the laser and turn its beam down onto the sensor.',
    hint: 'Belt the wheel to a generator. Select the generator and use Power on the laser. A mirror tilted 45° can turn the beam down.',
    parts: [
      part('starter', 'steel_ball', 200, 140),
      part('runner', 'gerbil', 220, 380),
      part('laser', 'laser', 560, 260, { requiresPower: true }),
      part('cell', 'sensor', 900, 520),
      part('bell', 'bell', 1040, 400),
    ],
    links: [{ id: 'signal', type: 'wire', fromId: 'cell', toId: 'bell' }],
    inventory: [{ type: 'generator', count: 1 }, { type: 'mirror', count: 1 }],
    solutionParts: [loose('gen', 'generator', 420, 440), loose('turn', 'mirror', 900, 260, undefined, 45)],
    solutionLinks: [
      { id: 'belt', type: 'belt', fromId: 'runner', toId: 'gen' },
      { id: 'lead', type: 'power', fromId: 'gen', toId: 'laser' },
    ],
  },
  {
    id: 42, act: 8, title: 'BURN AFTER READING', subtitle: 'A spark on a string', icon: 'candle',
    goalDescription: 'Burn through the rope holding the seesaw and guide terracotta into the basket.',
    hint: 'Lay the fuse across the rope. Its red tip gets a teal ring near the candle flame. Tilt a plank under the ball.',
    objectives: [
      { kind: 'released', label: 'Beam free', targets: ['beam'] },
      { kind: 'filled', label: 'Basket', targets: ['catch'] },
    ],
    parts: [
      part('wax', 'candle', 360, 300),
      part('stand', 'plank', 360, 339, { width: 80 }),
      part('hook', 'eye_hook', 500, 140),
      part('beam', 'seesaw', 412, 380),
      part('red', 'rubber_ball', 460, 334),
      part('catch', 'basket', 800, 600, { acceptBall: 'rubber_ball' }),
    ],
    links: [{ id: 'line', type: 'rope', fromId: 'hook', toId: 'beam', toSide: 1 }],
    inventory: [{ type: 'fuse', count: 1, props: { width: 160 } }, { type: 'plank', count: 1, props: { width: 240 } }],
    solutionParts: [
      loose('timer', 'fuse', 460, 260, { width: 160 }),
      loose('slope', 'plank', 600, 520, { width: 240 }, 15),
    ],
  },
  {
    id: 43, act: 8, title: 'CROSS FIRE', subtitle: 'A moving target', icon: 'fuse',
    goalDescription: 'Cut the swinging bucket free with a moving spark and land it on the switch.',
    hint: 'Flip the fuse so the red end sits on the right, by the flame. Meet the rope as it swings through the middle. Angle the plank to guide the falling bucket onto the switch.',
    objectives: [
      { kind: 'released', label: 'Bucket free', targets: ['pail'] },
      { kind: 'triggered', label: 'Switch', targets: ['button'] },
    ],
    parts: [
      part('wax', 'candle', 840, 260),
      part('stand', 'plank', 840, 299, { width: 80 }),
      part('hook', 'eye_hook', 720, 140),
      part('pail', 'bucket', 480, 300),
      part('button', 'switch', 920, 657),
      part('base', 'plank', 920, 686, { width: 120 }),
    ],
    links: [{ id: 'line', type: 'rope', fromId: 'hook', toId: 'pail' }],
    inventory: [{ type: 'fuse', count: 1 }, { type: 'plank', count: 1, props: { width: 220 } }],
    solutionParts: [
      { ...loose('timer', 'fuse', 760, 220), flipped: true },
      loose('ramp', 'plank', 780, 560, { width: 220 }, 30),
    ],
  },
  {
    id: 44, act: 8, title: 'HOT START', subtitle: 'Fire, motion and wind', icon: 'windmill',
    goalDescription: 'Start the windmill and carry steel left into the basket.',
    hint: 'Wire a fuse to the fan. Place a windmill in the breeze and belt it to a generator. Power both the laser and motor. Mesh a second gear to reverse the drive.',
    parts: [
      part('wax', 'candle', 200, 520),
      part('stand', 'plank', 200, 559, { width: 80 }),
      part('fan', 'fan', 160, 240, { initiallyPowered: false }),
      part('motor', 'motor', 760, 200, { requiresPower: true }),
      part('out', 'gear', 1020, 360),
      part('belt', 'conveyor', 920, 500, { width: 240 }),
      part('laser', 'laser', 540, 440, { requiresPower: true }, -90),
      part('sensor', 'sensor', 540, 180),
      { ...part('gate', 'trapdoor', 880, 340), flipped: true },
      part('load', 'steel_ball', 880, 220),
      part('basket', 'basket', 620, 600, { acceptBall: 'steel_ball' }),
    ],
    links: [
      { id: 'output', type: 'belt', fromId: 'out', toId: 'belt' },
      { id: 'release', type: 'wire', fromId: 'sensor', toId: 'gate' },
    ],
    inventory: [{ type: 'fuse', count: 1 }, { type: 'windmill', count: 1 }, { type: 'generator', count: 1 }, { type: 'gear', count: 1 }],
    solutionParts: [
      loose('timer', 'fuse', 280, 480), loose('rotor', 'windmill', 380, 240),
      loose('gen', 'generator', 400, 400), loose('reverse', 'gear', 1020, 280),
    ],
    solutionLinks: [
      { id: 'light', type: 'wire', fromId: 'timer', toId: 'fan' },
      { id: 'shaft', type: 'belt', fromId: 'rotor', toId: 'gen' },
      { id: 'lead', type: 'power', fromId: 'gen', toId: 'motor' },
      { id: 'beam', type: 'power', fromId: 'gen', toId: 'laser' },
      { id: 'drive', type: 'belt', fromId: 'motor', toId: 'reverse' },
    ],
  },
  {
    id: 45, act: 8, title: 'CATCH THE DRAFT', subtitle: 'Power & Timing finale', icon: 'fan',
    goalDescription: 'Power the fan and time the gust to carry the rising balloon to the bell.',
    hint: 'Punch the wheel to power the fan through a generator. Wire the fuse to the fan. If the balloon passes below the bell, lengthen the fuse.',
    parts: [
      part('starter', 'steel_ball', 120, 140),
      part('runner', 'gerbil', 360, 300),
      part('wax', 'candle', 320, 600),
      part('stand', 'plank', 320, 639, { width: 80 }),
      part('fan', 'fan', 540, 300, { requiresPower: true, initiallyPowered: false }),
      part('air', 'balloon', 660, 600),
      part('bell', 'bell', 980, 120, { acceptBall: 'balloon' }),
    ],
    links: [],
    inventory: [{ type: 'boxing_glove', count: 1 }, { type: 'generator', count: 1 }, { type: 'fuse', count: 1 }],
    solutionParts: [
      loose('punch', 'boxing_glove', 180, 300), loose('gen', 'generator', 380, 440),
      loose('timer', 'fuse', 420, 560, { width: 160 }),
    ],
    solutionLinks: [
      { id: 'control', type: 'wire', fromId: 'timer', toId: 'fan' },
      { id: 'shaft', type: 'belt', fromId: 'runner', toId: 'gen' },
      { id: 'lead', type: 'power', fromId: 'gen', toId: 'fan' },
    ],
  },
];

import { LevelDefinition } from '../types/game';
import { loose, part } from './builders';

const socket = { requiresPower: true };

export const CLOCKWORK_LEVELS: LevelDefinition[] = [
  {
    id: 56, act: 11, title: 'WIND IT BACK', slug: 'wind-it-back', icon: 'jack_box',
    goalDescription: 'Ring the bell with the steel ball.',
    hint: 'Put the jack-in-the-box low beneath the steel ball. A full turn fires the lid. Mesh another gear with the driven one, then belt it to the jack-in-the-box to throw left.',
    objectives: [
      { kind: 'rung', label: 'Bell rung', targets: ['bell'] },
    ],
    parts: [
      part('starter', 'rubber_ball', 1020, 120),
      part('runner', 'gerbil', 1020, 280),
      part('shaft', 'gear', 1000, 420),
      part('steel', 'steel_ball', 820, 240),
      part('wall', 'plank', 620, 510, { width: 300 }, 90),
      part('bell', 'bell', 420, 400, { acceptBall: 'steel_ball' }),
    ],
    links: [{ id: 'input', type: 'belt', fromId: 'runner', toId: 'shaft' }],
    inventory: [{ type: 'jack_box', count: 1 }, { type: 'gear', count: 1 }],
    solutionParts: [loose('box', 'jack_box', 820, 580), loose('reverse', 'gear', 1000, 500)],
    solutionLinks: [{ id: 'drive', type: 'belt', fromId: 'reverse', toId: 'box' }],
  },
  {
    id: 57, act: 11, title: 'PULL FOR LIGHT', slug: 'pull-for-light', icon: 'bulb',
    goalDescription: 'Turn on the pull-cord bulb and keep the candle burning for two seconds.',
    hint: 'Rope the bucket over the pulley to the pull-cord bulb. Guide the steel ball into the bucket, turn the beam downward and place the magnifying glass one focal length above the wick.',
    objectives: [
      { kind: 'powered', label: 'Pull-cord bulb', targets: ['bulb'] },
      { kind: 'lit', label: 'Candle lit', targets: ['wax'], holdFor: 2 },
    ],
    parts: [
      part('steel', 'steel_ball', 140, 160),
      part('guide', 'pulley', 380, 160),
      part('pail', 'bucket', 356, 480),
      part('bulb', 'bulb', 640, 280),
      part('wax', 'candle', 980, 580, { initiallyPowered: false }),
      part('stand', 'plank', 980, 619, { width: 80 }),
    ],
    links: [],
    inventory: [{ type: 'plank', count: 1, props: { width: 200 } }, { type: 'mirror', count: 1 }, { type: 'magnifier', count: 1 }],
    solutionParts: [
      loose('ramp', 'plank', 140, 280, { width: 200 }, 15),
      loose('turn', 'mirror', 980, 280, undefined, 45),
      loose('lens', 'magnifier', 980, 400),
    ],
    solutionLinks: [{ id: 'pull', type: 'rope', fromId: 'pail', toId: 'bulb', viaIds: ['guide'] }],
  },
  {
    id: 58, act: 11, title: 'SUN MILL', slug: 'sun-mill', icon: 'solar_panel',
    goalDescription: 'Keep the fan running for two seconds and catch the steel ball in the basket.',
    hint: 'Reflect the laser down and under the screen. Connect the solar panel to the fan with a gold lead. Catch the breeze and drive the conveyor.',
    objectives: [
      { kind: 'powered', label: 'Fan', targets: ['fan'], holdFor: 2 },
      { kind: 'filled', label: 'Steel ball', targets: ['basket'] },
    ],
    parts: [
      part('laser', 'laser', 140, 180),
      part('screen', 'plank', 500, 220, { width: 260 }, 90),
      part('panel', 'solar_panel', 640, 400),
      part('fan', 'fan', 760, 220, socket),
      part('steel', 'steel_ball', 740, 410),
      part('track', 'conveyor', 780, 520, { width: 320 }),
      part('basket', 'basket', 1060, 600, { acceptBall: 'steel_ball' }),
    ],
    links: [],
    inventory: [{ type: 'mirror', count: 2 }, { type: 'windmill', count: 1 }],
    solutionParts: [
      loose('upper', 'mirror', 340, 180, undefined, 45),
      loose('lower', 'mirror', 340, 400, undefined, 45),
      loose('mill', 'windmill', 980, 220),
    ],
    solutionLinks: [
      { id: 'supply', type: 'power', fromId: 'panel', toId: 'fan' },
      { id: 'drive', type: 'belt', fromId: 'mill', toId: 'track' },
    ],
  },
  {
    id: 59, act: 11, title: 'AIR MAIL', slug: 'air-mail', icon: 'rocket',
    goalDescription: 'Light the pull-cord bulb, break the roof and send the rocket out through the top of the board.',
    hint: 'Wind the jack-in-the-box with the windmill. Adjust its height to land the steel ball in the bucket. Rope the bucket over the pulley to the pull-cord bulb and focus the beam on the red fuse tip.',
    objectives: [
      { kind: 'powered', label: 'Pull-cord bulb', targets: ['bulb'] },
      { kind: 'broken', label: 'Roof', targets: ['roof'] },
      { kind: 'exit', edge: 'top', label: 'Exit', targets: ['ship'] },
    ],
    parts: [
      part('fan', 'fan', 120, 180),
      part('steel', 'steel_ball', 240, 360),
      part('divider', 'plank', 460, 520, { width: 280 }, 90),
      part('guide', 'pulley', 684, 160),
      part('pail', 'bucket', 660, 480),
      part('bulb', 'bulb', 800, 240),
      part('timer', 'fuse', 970, 500, { width: 140 }),
      part('ship', 'rocket', 1060, 470),
      part('pad', 'plank', 1060, 523, { width: 80 }),
      part('roof', 'brick_wall', 1060, 220),
    ],
    links: [],
    inventory: [{ type: 'jack_box', count: 1 }, { type: 'windmill', count: 1 }, { type: 'mirror', count: 1 }, { type: 'magnifier', count: 1 }],
    solutionParts: [
      loose('box', 'jack_box', 240, 580), loose('mill', 'windmill', 280, 180),
      loose('turn', 'mirror', 900, 240, undefined, 45), loose('glass', 'magnifier', 900, 360),
    ],
    solutionLinks: [
      { id: 'wind', type: 'belt', fromId: 'mill', toId: 'box' },
      { id: 'pull', type: 'rope', fromId: 'pail', toId: 'bulb', viaIds: ['guide'] },
    ],
  },
  {
    id: 60, act: 11, title: 'MIDNIGHT SPECIAL', slug: 'midnight-special', icon: 'jack_box', iconLoad: 'mouse',
    goalDescription: 'Get the mouse home, run the motor and keep the cat watching the fish for two seconds.',
    hint: 'Rope the bucket over the pulley to the pull-cord bulb. Reflect its beam down to the solar panel and power the motor. Wind a jack-in-the-box beneath the mouse and put the fishbowl beside the cat.',
    objectives: [
      { kind: 'powered', label: 'Motor', targets: ['motor'] },
      { kind: 'triggered', label: 'Watching', targets: ['cat'], holdFor: 2 },
      { kind: 'triggered', label: 'Home', targets: ['home'] },
    ],
    parts: [
      part('steel', 'steel_ball', 156, 240),
      part('guide', 'pulley', 180, 130),
      part('pail', 'bucket', 156, 500),
      part('bulb', 'bulb', 320, 420),
      part('mouse', 'mouse', 440, 500),
      part('panel', 'solar_panel', 600, 500),
      part('motor', 'motor', 840, 580, socket),
      { ...part('cat', 'cat', 800, 322), flipped: true },
      part('shelf', 'plank', 866, 360, { width: 468 }),
      part('home', 'mouse_hole', 1040, 316),
    ],
    links: [],
    inventory: [{ type: 'jack_box', count: 1 }, { type: 'mirror', count: 1 }, { type: 'fishbowl', count: 1 }],
    solutionParts: [
      loose('box', 'jack_box', 440, 560), loose('turn', 'mirror', 600, 420, undefined, 45),
      loose('bowl', 'fishbowl', 680, 320),
    ],
    solutionLinks: [
      { id: 'pull', type: 'rope', fromId: 'pail', toId: 'bulb', viaIds: ['guide'] },
      { id: 'lead', type: 'power', fromId: 'panel', toId: 'motor' },
      { id: 'wind', type: 'belt', fromId: 'motor', toId: 'box' },
    ],
  },
];

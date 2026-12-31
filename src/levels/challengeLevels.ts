import { LevelDefinition } from '../types/game';
import { loose, part } from './builders';

export const CHALLENGE_LEVELS: LevelDefinition[] = [
  {
    id: 16,
    act: 'bonus',
    title: 'OUT OF REACH',
    goalDescription: 'Catch the steel ball in the basket.',
    hint: 'Blow the balloon past the shelf. Tap the pin, then the trapdoor to wire them together.',
    icon: 'balloon',
    parts: [
      part('l16_balloon', 'balloon', 280, 560),
      part('l16_shelf', 'plank', 320, 340, { width: 260 }),
      part('l16_pin', 'pin', 680, 200),
      part('l16_steel', 'steel_ball', 900, 200),
      part('l16_trap', 'trapdoor', 900, 240),
      part('l16_ramp', 'plank', 840, 420, { width: 220 }, -15),
      part('l16_basket', 'basket', 660, 560),
    ],
    links: [],
    inventory: [
      { type: 'fan', count: 1 },
    ],
    solutionParts: [
      loose('s16_fan', 'fan', 140, 460),
    ],
    solutionLinks: [
      { id: 's16_w', type: 'wire', fromId: 'l16_pin', toId: 'l16_trap' },
    ],
  },
  {
    id: 17,
    act: 'bonus',
    title: 'RETURN TRIP',
    goalDescription: 'Get the steel ball into the basket on the left.',
    hint: 'Put the wheel under the terracotta ball. Flip it, belt it to the conveyor and build a return ramp.',
    icon: 'gerbil',
    parts: [
      part('l17_start', 'rubber_ball', 1040, 140),
      part('l17_steel', 'steel_ball', 410, 150),
      part('l17_launch', 'plank', 520, 230, { width: 300 }, 15),
      { ...part('l17_conv', 'conveyor', 840, 380, { width: 280 }), flipped: true },
      part('l17_basket', 'basket', 300, 600, { acceptBall: 'steel_ball' }),
    ],
    links: [],
    inventory: [
      { type: 'plank', count: 1, props: { width: 200 } },
      { type: 'gerbil', count: 1 },
    ],
    solutionParts: [
      loose('s17_bridge', 'plank', 540, 440, { width: 200 }, -15),
      { ...loose('s17_motor', 'gerbil', 1040, 520), flipped: true },
    ],
    solutionLinks: [
      { id: 's17_b', type: 'belt', fromId: 's17_motor', toId: 'l17_conv' },
    ],
  },
  {
    id: 18,
    act: 'bonus',
    title: 'LAST DOMINO',
    goalDescription: 'Catch the rubber ball in the basket below it.',
    hint: 'Fill the gap in the middle first. Leave the last tile enough room to tip under the sloping cover.',
    icon: 'domino',
    parts: [
      part('l18_steel', 'steel_ball', 150, 170),
      part('l18_launch', 'plank', 260, 240, { width: 240 }, 15),
      part('l18_shelf', 'plank', 580, 360, { width: 360 }),
      part('l18_d0', 'domino', 460, 318),
      part('l18_d1', 'domino', 500, 318),
      part('l18_d2', 'domino', 540, 318),
      part('l18_d3', 'domino', 620, 318),
      part('l18_d4', 'domino', 660, 318),
      part('l18_switch', 'switch', 790, 380),
      part('l18_trap', 'trapdoor', 1000, 280),
      part('l18_rubber', 'rubber_ball', 1000, 240),
      part('l18_basket', 'basket', 1000, 560, { acceptBall: 'rubber_ball' }),
      part('l18_roof', 'plank', 820, 310, { width: 140 }, 30),
    ],
    links: [
      { id: 'l18_w', type: 'wire', fromId: 'l18_switch', toId: 'l18_trap' },
    ],
    inventory: [
      { type: 'domino', count: 2 },
    ],
    solutionParts: [
      loose('s18_mid', 'domino', 580, 320),
      loose('s18_end', 'domino', 720, 320),
    ],
  },
  {
    id: 19,
    act: 'bonus',
    title: 'TWO OF A KIND',
    objectives: [
      { kind: 'triggered', label: 'Gate open', targets: ['l19_trap'] },
      { kind: 'filled', label: 'Terracotta', targets: ['l19_basket'] },
    ],
    goalDescription: 'Open the trapdoor and get the rubber ball into the basket.',
    hint: 'Wire the switch to the gate. Blow the lighter ball right and give the heavier one a slope to the left.',
    icon: 'fan',
    parts: [
      part('l19_rubber', 'rubber_ball', 520, 260),
      part('l19_steel', 'steel_ball', 520, 180),
      part('l19_switch', 'switch', 420, 560),
      part('l19_shelf', 'plank', 420, 590, { width: 160 }),
      part('l19_trap', 'trapdoor', 780, 440),
      part('l19_basket', 'basket', 780, 600, { acceptBall: 'rubber_ball' }),
      part('l19_wall', 'plank', 850, 370, { width: 220 }, -90),
    ],
    links: [],
    inventory: [
      { type: 'fan', count: 1 },
      { type: 'plank', count: 1, props: { width: 180 } },
    ],
    solutionParts: [
      loose('s19_fan', 'fan', 360, 340),
      loose('s19_ramp', 'plank', 580, 420, { width: 180 }, -15),
    ],
    solutionLinks: [
      { id: 's19_w', type: 'wire', fromId: 'l19_switch', toId: 'l19_trap' },
    ],
  },
  {
    id: 20,
    act: 'bonus',
    title: 'THE LONG WAY HOME',
    goalDescription: 'Ring the bell on the left with the rubber ball.',
    hint: 'Route the bucket rope over the pulley to the gate. Tilt a ramp toward the bucket and a spring toward the bell.',
    icon: 'spring',
    parts: [
      part('l20_rubber', 'rubber_ball', 500, 240),
      part('l20_trap', 'trapdoor', 500, 280),
      part('l20_bucket', 'bucket', 780, 520),
      part('l20_pulley', 'pulley', 756, 150),
      part('l20_steel', 'steel_ball', 1040, 160),
      part('l20_bell', 'bell', 220, 260, { acceptBall: 'rubber_ball' }),
      part('l20_roof', 'plank', 220, 200, { width: 200 }),
      part('l20_wall', 'plank', 660, 530, { width: 220 }, 90),
    ],
    links: [],
    inventory: [
      { type: 'plank', count: 1, props: { width: 200 } },
      { type: 'spring', count: 1 },
    ],
    solutionParts: [
      loose('s20_ramp', 'plank', 1000, 360, { width: 200 }, -15),
      loose('s20_spring', 'spring', 500, 580, undefined, -15),
    ],
    solutionLinks: [
      { id: 's20_r', type: 'rope', fromId: 'l20_bucket', toId: 'l20_trap', viaId: 'l20_pulley' },
    ],
  },
];

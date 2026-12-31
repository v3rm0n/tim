import { LevelDefinition } from '../types/game';

const deg = (d: number) => (d * Math.PI) / 180;

export const CHALLENGE_LEVELS: LevelDefinition[] = [
  {
    id: 16,
    act: 'bonus',
    title: 'OUT OF REACH',
    subtitle: 'Airflow & Signals',
    goalDescription: 'Wire the pin to the gate. Pop the balloon to release the steel ball into the basket.',
    hint: 'Blow the balloon past the shelf. Tap the pin, then the trapdoor to wire them together.',
    icon: 'balloon',
    parts: [
      { id: 'l16_balloon', type: 'balloon', x: 280, y: 560, angle: 0, flipped: false, locked: true },
      { id: 'l16_shelf', type: 'plank', x: 320, y: 340, angle: 0, flipped: false, locked: true, props: { width: 260 } },
      { id: 'l16_pin', type: 'pin', x: 680, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l16_steel', type: 'steel_ball', x: 900, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l16_trap', type: 'trapdoor', x: 900, y: 240, angle: 0, flipped: false, locked: true },
      { id: 'l16_ramp', type: 'plank', x: 840, y: 420, angle: deg(-15), flipped: false, locked: true, props: { width: 220 } },
      { id: 'l16_basket', type: 'basket', x: 660, y: 560, angle: 0, flipped: false, locked: true },
    ],
    links: [],
    inventory: [
      { type: 'fan', count: 1 },
    ],
    solutionParts: [
      { id: 's16_fan', type: 'fan', x: 140, y: 460, angle: 0, flipped: false, locked: false },
    ],
    solutionLinks: [
      { id: 's16_w', type: 'wire', fromId: 'l16_pin', toId: 'l16_trap' },
    ],
  },
  {
    id: 17,
    act: 'bonus',
    title: 'RETURN TRIP',
    subtitle: 'Gerbil Power',
    goalDescription: 'Wake the gerbil with terracotta and send steel back to the basket.',
    hint: 'Put the wheel under the terracotta ball. Flip it, belt it to the conveyor and build a return ramp.',
    icon: 'gerbil',
    parts: [
      { id: 'l17_start', type: 'rubber_ball', x: 1040, y: 140, angle: 0, flipped: false, locked: true },
      { id: 'l17_steel', type: 'steel_ball', x: 410, y: 150, angle: 0, flipped: false, locked: true },
      { id: 'l17_launch', type: 'plank', x: 520, y: 230, angle: deg(15), flipped: false, locked: true, props: { width: 300 } },
      { id: 'l17_conv', type: 'conveyor', x: 840, y: 380, angle: 0, flipped: true, locked: true, props: { width: 280 } },
      { id: 'l17_basket', type: 'basket', x: 300, y: 600, angle: 0, flipped: false, locked: true, props: { acceptBall: 'steel_ball' } },
    ],
    links: [],
    inventory: [
      { type: 'plank', count: 1, props: { width: 200 } },
      { type: 'gerbil', count: 1 },
    ],
    solutionParts: [
      { id: 's17_bridge', type: 'plank', x: 540, y: 440, angle: deg(-15), flipped: false, locked: false, props: { width: 200 } },
      { id: 's17_motor', type: 'gerbil', x: 1040, y: 520, angle: 0, flipped: true, locked: false },
    ],
    solutionLinks: [
      { id: 's17_b', type: 'belt', fromId: 's17_motor', toId: 'l17_conv' },
    ],
  },
  {
    id: 18,
    act: 'bonus',
    title: 'LAST DOMINO',
    subtitle: 'Timing & Spacing',
    goalDescription: 'Finish the domino row so the last tile presses the switch and releases the terracotta ball.',
    hint: 'Fill the gap in the middle first. Leave the last tile enough room to tip under the sloping cover.',
    icon: 'domino',
    parts: [
      { id: 'l18_steel', type: 'steel_ball', x: 150, y: 170, angle: 0, flipped: false, locked: true },
      { id: 'l18_launch', type: 'plank', x: 260, y: 240, angle: deg(15), flipped: false, locked: true, props: { width: 240 } },
      { id: 'l18_shelf', type: 'plank', x: 580, y: 360, angle: 0, flipped: false, locked: true, props: { width: 360 } },
      { id: 'l18_d0', type: 'domino', x: 460, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l18_d1', type: 'domino', x: 500, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l18_d2', type: 'domino', x: 540, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l18_d3', type: 'domino', x: 620, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l18_d4', type: 'domino', x: 660, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l18_switch', type: 'switch', x: 790, y: 380, angle: 0, flipped: false, locked: true },
      { id: 'l18_trap', type: 'trapdoor', x: 1000, y: 280, angle: 0, flipped: false, locked: true },
      { id: 'l18_rubber', type: 'rubber_ball', x: 1000, y: 240, angle: 0, flipped: false, locked: true },
      { id: 'l18_basket', type: 'basket', x: 1000, y: 560, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
      { id: 'l18_roof', type: 'plank', x: 820, y: 310, angle: deg(30), flipped: false, locked: true, props: { width: 140 } },
    ],
    links: [
      { id: 'l18_w', type: 'wire', fromId: 'l18_switch', toId: 'l18_trap' },
    ],
    inventory: [
      { type: 'domino', count: 2 },
    ],
    solutionParts: [
      { id: 's18_mid', type: 'domino', x: 580, y: 320, angle: 0, flipped: false, locked: false },
      { id: 's18_end', type: 'domino', x: 720, y: 320, angle: 0, flipped: false, locked: false },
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
    subtitle: 'Airflow & Weight',
    goalDescription: 'Send steel to the switch and the terracotta ball through the trapdoor into the basket.',
    hint: 'Wire the switch to the gate. Blow the lighter ball right and give the heavier one a slope to the left.',
    icon: 'fan',
    parts: [
      { id: 'l19_rubber', type: 'rubber_ball', x: 520, y: 260, angle: 0, flipped: false, locked: true },
      { id: 'l19_steel', type: 'steel_ball', x: 520, y: 180, angle: 0, flipped: false, locked: true },
      { id: 'l19_switch', type: 'switch', x: 420, y: 560, angle: 0, flipped: false, locked: true },
      { id: 'l19_shelf', type: 'plank', x: 420, y: 590, angle: 0, flipped: false, locked: true, props: { width: 160 } },
      { id: 'l19_trap', type: 'trapdoor', x: 780, y: 440, angle: 0, flipped: false, locked: true },
      { id: 'l19_basket', type: 'basket', x: 780, y: 600, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
      { id: 'l19_wall', type: 'plank', x: 850, y: 370, angle: deg(-90), flipped: false, locked: true, props: { width: 220 } },
    ],
    links: [],
    inventory: [
      { type: 'fan', count: 1 },
      { type: 'plank', count: 1, props: { width: 180 } },
    ],
    solutionParts: [
      { id: 's19_fan', type: 'fan', x: 360, y: 340, angle: 0, flipped: false, locked: false },
      { id: 's19_ramp', type: 'plank', x: 580, y: 420, angle: deg(-15), flipped: false, locked: false, props: { width: 180 } },
    ],
    solutionLinks: [
      { id: 's19_w', type: 'wire', fromId: 'l19_switch', toId: 'l19_trap' },
    ],
  },
  {
    id: 20,
    act: 'bonus',
    title: 'THE LONG WAY HOME',
    subtitle: 'Counterweight & Rebound',
    goalDescription: 'Load the bucket with steel, then launch the released terracotta ball into the marked bell.',
    hint: 'Route the bucket rope over the pulley to the gate. Tilt a ramp toward the bucket and a spring toward the bell.',
    icon: 'spring',
    parts: [
      { id: 'l20_rubber', type: 'rubber_ball', x: 500, y: 240, angle: 0, flipped: false, locked: true },
      { id: 'l20_trap', type: 'trapdoor', x: 500, y: 280, angle: 0, flipped: false, locked: true },
      { id: 'l20_bucket', type: 'bucket', x: 780, y: 520, angle: 0, flipped: false, locked: true },
      { id: 'l20_pulley', type: 'pulley', x: 756, y: 150, angle: 0, flipped: false, locked: true },
      { id: 'l20_steel', type: 'steel_ball', x: 1040, y: 160, angle: 0, flipped: false, locked: true },
      { id: 'l20_bell', type: 'bell', x: 220, y: 260, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
      { id: 'l20_roof', type: 'plank', x: 220, y: 200, angle: 0, flipped: false, locked: true, props: { width: 200 } },
      { id: 'l20_wall', type: 'plank', x: 660, y: 530, angle: deg(90), flipped: false, locked: true, props: { width: 220 } },
    ],
    links: [],
    inventory: [
      { type: 'plank', count: 1, props: { width: 200 } },
      { type: 'spring', count: 1 },
    ],
    solutionParts: [
      { id: 's20_ramp', type: 'plank', x: 1000, y: 360, angle: deg(-15), flipped: false, locked: false, props: { width: 200 } },
      { id: 's20_spring', type: 'spring', x: 500, y: 580, angle: deg(-15), flipped: false, locked: false },
    ],
    solutionLinks: [
      { id: 's20_r', type: 'rope', fromId: 'l20_bucket', toId: 'l20_trap', viaId: 'l20_pulley' },
    ],
  },
];

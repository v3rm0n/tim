import { POWER_LEVELS } from './powerLevels';
import { CLOCKWORK_LEVELS } from './clockworkLevels';
import { ANIMAL_LEVELS } from './animalLevels';
import { SPARKS_LEVELS } from './sparksLevels';
import { MISCHIEF_LEVELS } from './mischiefLevels';
import { GRAVITY_LEVELS } from './gravityLevels';
import { MASTER_LEVELS } from './masterLevels';
import { MACHINE_LEVELS } from './machineLevels';
import { CHALLENGE_LEVELS } from './challengeLevels';
import { LevelDefinition } from '../types/game';
import { loose, part } from './builders';

// IDs are persistent save keys. Array order sets the level numbers shown to players.
export const CAMPAIGN_LEVELS: LevelDefinition[] = [
  // =========================================================================
  // ACT 01 · GRAVITY & MOTION (Levels 01–05)
  // =========================================================================
  {
    id: 1,
    act: 1,
    title: 'FIRST ROLL',
    slug: 'first-roll',
    autoResetAfter: 8,
    goalDescription: 'Get the steel ball into the basket.',
    hints: [
      'Carry the fall forward in two small steps.',
      'Match the slope of the starting ramp. Leave a small drop between the two planks.',
    ],
    icon: 'plank',
    picture: true,
    parts: [
      part('first-roll-shelf', 'plank', 260, 240, { width: 220 }, 15),
      part('first-roll-ball', 'steel_ball', 190, 185),
      part('first-roll-basket', 'basket', 940, 560),
    ],
    links: [],
    inventory: [{ type: 'plank', count: 2, props: { width: 220 } }],
    solutionParts: [
      loose('first-roll-solution-p1', 'plank', 520, 340, { width: 220 }, 15),
      loose('first-roll-solution-p2', 'plank', 700, 440, { width: 220 }, 15),
    ],
  },
  {
    id: 2,
    act: 1,
    title: 'DOMINO EFFECT',
    slug: 'domino-effect',
    autoResetAfter: 9,
    goalDescription: 'Catch the rubber ball in the basket.',
    hints: [
      'Start the chain at one end of the shelf. Be ready for the ball at the other end.',
      'Use one plank to reach the dominoes and the other to catch the rubber ball as it leaves the shelf.',
    ],
    icon: 'domino',
    picture: true,
    parts: [
      part('domino-effect-top', 'plank', 220, 220, { width: 180 }, 15),
      part('domino-effect-steel', 'steel_ball', 165, 170),
      part('domino-effect-mid', 'plank', 640, 360, { width: 320 }),
      part('domino-effect-d1', 'domino', 550, 318),
      part('domino-effect-d2', 'domino', 590, 318),
      part('domino-effect-d3', 'domino', 630, 318),
      part('domino-effect-d4', 'domino', 670, 318),
      part('domino-effect-rubber', 'rubber_ball', 725, 330),
      part('domino-effect-basket', 'basket', 1180, 620, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    inventory: [{ type: 'plank', count: 2, props: { width: 200 } }],
    solutionParts: [
      loose('domino-effect-solution-p1', 'plank', 400, 320, { width: 200 }, 15),
      loose('domino-effect-solution-p2', 'plank', 940, 480, { width: 200 }, 15),
    ],
  },
  {
    id: 3,
    act: 1,
    title: 'SPRING FLING',
    slug: 'spring-fling',
    autoResetAfter: 6,
    goalDescription: 'Get the rubber ball into the basket beyond the wall.',
    hints: [
      'Pass under the first wall and over the second.',
      'Roll the ball down a short ramp. Place the spring below the gap and tilt it toward the basket.',
    ],
    icon: 'spring',
    picture: true,
    parts: [
      part('spring-fling-ball', 'rubber_ball', 180, 220),
      part('spring-fling-divider', 'plank', 320, 240, { width: 440 }, 90),
      part('spring-fling-wall', 'plank', 580, 500, { width: 220 }, 90),
      part('spring-fling-basket', 'basket', 840, 540, { width: 160 }),
    ],
    links: [],
    inventory: [
      { type: 'spring', count: 1 },
      { type: 'plank', count: 1, props: { width: 180 } },
    ],
    solutionParts: [
      loose('spring-fling-solution-pl', 'plank', 180, 500, { width: 180 }, 15),
      loose('spring-fling-solution-sp', 'spring', 320, 620, undefined, 15),
    ],
  },
  {
    id: 4,
    act: 1,
    title: 'SEESAW LAUNCH',
    slug: 'seesaw-launch',
    autoResetAfter: 6,
    goalDescription: 'Ring the high bell with the rubber ball.',
    hints: [
      'A heavy drop can send the lighter ball up and past the bell.',
      'Drop the steel ball onto the left end of the seesaw. Stand the plank on end to bank the rubber ball back toward the bell.',
    ],
    icon: 'seesaw',
    picture: true,
    parts: [
      part('seesaw-launch-seesaw', 'seesaw', 540, 540),
      part('seesaw-launch-rubber', 'rubber_ball', 615, 495),
      part('seesaw-launch-bell', 'bell', 620, 240, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    inventory: [
      { type: 'steel_ball', count: 1 },
      { type: 'plank', count: 1, props: { width: 160 } },
    ],
    solutionParts: [
      loose('seesaw-launch-solution-sb', 'steel_ball', 460, 200),
      loose('seesaw-launch-solution-bank', 'plank', 740, 260, { width: 160 }, 75),
    ],
  },
  {
    id: 5,
    act: 1,
    title: 'CURVED DESCENT',
    slug: 'curved-descent',
    autoResetAfter: 8,
    goalDescription: 'Roll the steel ball through the chute and across both planks into the basket.',
    objectives: [
      { kind: 'route', label: 'Chute and planks', mover: 'steel_ball', targets: ['chute', 'plank', 'plank'] },
      { kind: 'filled', label: 'Basket', targets: ['curved-descent-basket'] },
    ],
    hints: [
      'Make the falling ball change direction before the long descent.',
      'Catch the drop in the chute. Stagger the two planks down from its lip toward the basket.',
    ],
    icon: 'chute',
    picture: true,
    parts: [
      part('curved-descent-ball', 'steel_ball', 260, 160),
      part('curved-descent-wall', 'plank', 380, 220, { width: 220 }, 90),
      part('curved-descent-basket', 'basket', 840, 600, { width: 154 }),
    ],
    links: [],
    inventory: [
      { type: 'chute', count: 1 },
      { type: 'plank', count: 2, props: { width: 180 } },
    ],
    solutionParts: [
      loose('curved-descent-solution-ch', 'chute', 280, 340),
      loose('curved-descent-solution-pl', 'plank', 380, 440, { width: 180 }, 15),
      loose('curved-descent-solution-end', 'plank', 580, 500, { width: 180 }),
    ],
  },

  // =========================================================================
  // ACT 02 · POWER & FORCES (Levels 06–10)
  // =========================================================================
  {
    id: 6,
    act: 2,
    title: 'BELT DRIVE',
    slug: 'belt-drive',
    autoResetAfter: 6,
    goalDescription: 'Get the steel ball into the basket on the far right.',
    hints: [
      'Give the load a powered ride and a smooth way off at the far end.',
      'Drop the motor below the conveyor. Tap Belt, then tap the conveyor. Place a gentle ramp just beyond its right roller.',
    ],
    icon: 'motor',
    parts: [
      part('belt-drive-ball', 'steel_ball', 460, 240),
      part('belt-drive-conv', 'conveyor', 540, 360, { width: 240 }),
      part('belt-drive-basket', 'basket', 1020, 550),
    ],
    links: [],
    linkInventory: { belt: 1 },
    inventory: [{ type: 'motor', count: 1 }, { type: 'plank', count: 1, props: { width: 180 } }],
    solutionParts: [
      loose('belt-drive-solution-ramp', 'plank', 780, 400, { width: 180 }, 15),
      loose('belt-drive-solution-m', 'motor', 420, 500),
    ],
    solutionLinks: [
      { id: 'sl6_b', type: 'belt', fromId: 'belt-drive-solution-m', toId: 'belt-drive-conv' },
    ],
  },
  {
    id: 8,
    act: 2,
    title: 'UP & AWAY',
    slug: 'up-and-away',
    autoResetAfter: 6,
    goalDescription: 'Ring the bell with the balloon.',
    hints: [
      'The balloon has to round the end of the shelf and come back.',
      'Blow right below the shelf. Flip the second fan to send the balloon back left above it.',
    ],
    icon: 'balloon',
    picture: true,
    parts: [
      part('up-and-away-balloon', 'balloon', 300, 560),
      part('up-and-away-shelf', 'plank', 250, 340, { width: 460 }),
      part('up-and-away-bell', 'bell', 300, 140, { acceptBall: 'balloon' }),
    ],
    links: [],
    inventory: [
      { type: 'fan', count: 2 },
    ],
    solutionParts: [
      loose('up-and-away-solution-fan', 'fan', 160, 460),
      { ...loose('up-and-away-solution-return', 'fan', 760, 280), flipped: true },
    ],
  },
  {
    id: 9,
    act: 2,
    title: 'MAGNETIC SHIFT',
    slug: 'magnetic-shift',
    autoResetAfter: 6,
    goalDescription: 'Get the steel ball into the basket across the gap.',
    hints: [
      'Pull the moving load across the gap from the far side.',
      'Pull the steel ball to the right from above. Try a level plank just beyond the chute to carry the ball over the gap.',
    ],
    icon: 'magnet',
    parts: [
      part('magnetic-shift-ball', 'steel_ball', 380, 150),
      part('magnetic-shift-chute', 'chute', 500, 420),
      part('magnetic-shift-basket', 'basket', 880, 570),
    ],
    links: [],
    inventory: [
      { type: 'magnet', count: 1, props: { power: 0.5 } },
      { type: 'plank', count: 1, props: { width: 160 } },
    ],
    solutionParts: [
      loose('magnetic-shift-solution-bridge', 'plank', 660, 500, { width: 160 }),
      loose('magnetic-shift-solution-mag', 'magnet', 540, 200, { power: 0.5 }),
    ],
  },
  {
    id: 12,
    act: 2,
    title: 'TRAPDOOR RELEASE',
    slug: 'trapdoor-release',
    autoResetAfter: 8,
    goalDescription: 'Open the trapdoor and catch the steel ball in the basket on the right.',
    hints: [
      'Use the first landing to open a path below.',
      'Wire the trip switch to the trapdoor. Give each ball a ramp of its own.',
    ],
    icon: 'switch',
    picture: true,
    signalPorts: { fixed: ['trapdoor-release-switch', 'trapdoor-release-trap'] },
    parts: [
      part('trapdoor-release-rubber', 'rubber_ball', 220, 200),
      part('trapdoor-release-swshelf', 'plank', 480, 590, { width: 160 }),
      part('trapdoor-release-switch', 'switch', 480, 560),
      part('trapdoor-release-trap', 'trapdoor', 860, 260),
      part('trapdoor-release-steel', 'steel_ball', 860, 220),
      part('trapdoor-release-basket', 'basket', 1100, 560, { acceptBall: 'steel_ball' }),
    ],
    links: [],
    solutionLinks: [
      { id: 'trapdoor-release-w', type: 'wire', fromId: 'trapdoor-release-switch', toId: 'trapdoor-release-trap' },
    ],
    linkInventory: { wire: 1 },
    inventory: [{ type: 'plank', count: 2, props: { width: 200 } }],
    solutionParts: [
      loose('trapdoor-release-solution-p1', 'plank', 240, 280, { width: 200 }, 15),
      loose('trapdoor-release-solution-p2', 'plank', 900, 400, { width: 200 }, 15),
    ],
  },
  {
    id: 10,
    act: 2,
    title: 'COUNTERWEIGHT',
    slug: 'counterweight',
    autoResetAfter: 8,
    goalDescription: 'Get the rubber ball into the basket on the left.',
    hints: [
      'Let the falling load do the work of opening the path.',
      'Tap the bucket, the pulley, then the trapdoor. Guide the steel ball into the bucket and the released rubber ball toward the left.',
    ],
    icon: 'bucket',
    parts: [
      part('counterweight-trap', 'trapdoor', 300, 280),
      part('counterweight-goalball', 'rubber_ball', 300, 245),
      part('counterweight-basket', 'basket', 100, 560, { acceptBall: 'rubber_ball' }),
      part('counterweight-pulley', 'pulley', 476, 140),
      part('counterweight-bucket', 'bucket', 500, 560),
      part('counterweight-steel', 'steel_ball', 940, 190),
      part('counterweight-top', 'plank', 940, 250, { width: 140 }, -15),
    ],
    links: [],
    solutionLinks: [
      { id: 'counterweight-rope', type: 'rope', fromId: 'counterweight-bucket', toId: 'counterweight-trap', viaId: 'counterweight-pulley' },
    ],
    linkInventory: { rope: 1 },
    inventory: [{ type: 'plank', count: 2, props: { width: 200 } }],
    solutionParts: [
      loose('counterweight-solution-pl', 'plank', 780, 320, { width: 200 }, -15),
      loose('counterweight-solution-return', 'plank', 260, 460, { width: 200 }, -15),
    ],
  },

  // =========================================================================
  // ACT 03 · TRIGGERS & PRECISION (Levels 11–15)
  // =========================================================================
  {
    id: 14,
    act: 3,
    title: 'LASER GATE',
    slug: 'laser-gate',
    autoResetAfter: 6,
    goalDescription: 'Get the balloon to ring the high bell.',
    hints: [
      'Choose where to bend the beam to start the breeze.',
      'Turn the beam down onto the light sensor. Wire the light sensor to your fan and aim below the shelf.',
    ],
    icon: 'sensor',
    picture: true,
    signalPorts: { fixed: ['laser-gate-sensor'], inventory: ['fan'] },
    parts: [
      part('laser-gate-laser', 'laser', 200, 200),
      part('laser-gate-sensor', 'sensor', 460, 360),
      part('laser-gate-balloon', 'balloon', 460, 560),
      part('laser-gate-blocker', 'plank', 480, 420, { width: 180 }),
      part('laser-gate-bell', 'bell', 880, 180, { acceptBall: 'balloon' }),
    ],
    links: [],
    linkInventory: { wire: 1 },
    inventory: [
      { type: 'mirror', count: 1 }, { type: 'fan', count: 1, props: { initiallyPowered: false } },
    ],
    solutionParts: [
      loose('laser-gate-solution-fan', 'fan', 320, 520, { initiallyPowered: false }),
      loose('laser-gate-solution-m1', 'mirror', 460, 200, undefined, 45),
    ],
    solutionLinks: [
      { id: 'laser-gate-solution-w', type: 'wire', fromId: 'laser-gate-sensor', toId: 'laser-gate-solution-fan' },
    ],
  },
  {
    id: 11,
    act: 3,
    title: 'LIGHT BOUNCE',
    slug: 'light-bounce',
    autoResetAfter: 6,
    goalDescription: 'Ring the bell and keep the light sensor lit for one second.',
    objectives: [
      { kind: 'triggered', label: 'Light sensor', targets: ['light-bounce-sensor'], holdFor: 1 },
      { kind: 'rung', label: 'Bell', targets: ['light-bounce-bell'] },
    ],
    hints: [
      'There is a clear path between the two barriers at two different heights.',
      'Aim high over the first wall, down the middle channel, then right under the second wall.',
    ],
    icon: 'laser',
    parts: [
      part('light-bounce-low', 'plank', 520, 460, { width: 440 }, 90),
      part('light-bounce-high', 'plank', 780, 250, { width: 460 }, 90),
      part('light-bounce-laser', 'laser', 240, 500, undefined, -90),
      part('light-bounce-sensor', 'sensor', 880, 500),
      part('light-bounce-bell', 'bell', 1020, 420),
    ],
    links: [
      { id: 'light-bounce-wire', type: 'wire', fromId: 'light-bounce-sensor', toId: 'light-bounce-bell' },
    ],
    inventory: [
      { type: 'mirror', count: 3 },
    ],
    solutionParts: [
      loose('light-bounce-solution-m1', 'mirror', 240, 180, undefined, -45),
      loose('light-bounce-solution-m2', 'mirror', 620, 180, undefined, 45),
      loose('light-bounce-solution-m3', 'mirror', 620, 500, undefined, 45),
    ],
  },
  {
    id: 7,
    act: 3,
    title: 'CHAIN REACTION',
    slug: 'chain-reaction',
    autoResetAfter: 12,
    goalDescription: 'Catch the rubber ball in the basket on the left.',
    hints: [
      'Start the top of the chain first, then bring the moving load back left.',
      'Complete the upper ramp. Wire the trip switch to the motor, belt it to the conveyor and catch the ball on its way left.',
    ],
    icon: 'conveyor',
    signalPorts: { fixed: ['chain-reaction-switch', 'chain-reaction-motor'] },
    parts: [
      part('chain-reaction-top', 'plank', 220, 220, { width: 180 }, 15),
      part('chain-reaction-steel', 'steel_ball', 165, 170),
      part('chain-reaction-domshelf', 'plank', 590, 360, { width: 220 }),
      part('chain-reaction-d1', 'domino', 550, 318),
      part('chain-reaction-d2', 'domino', 590, 318),
      part('chain-reaction-d3', 'domino', 630, 318),
      part('chain-reaction-d4', 'domino', 670, 318),
      part('chain-reaction-switch', 'switch', 740, 390),
      { ...part('chain-reaction-motor', 'motor', 1040, 270, { initiallyPowered: false }), flipped: true },
      part('chain-reaction-conv', 'conveyor', 880, 480, { width: 240 }),
      part('chain-reaction-rubber', 'rubber_ball', 950, 420),
      part('chain-reaction-basket', 'basket', 420, 600, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    linkInventory: { belt: 1, wire: 1 },
    inventory: [
      { type: 'plank', count: 2, props: { width: 200 } },
    ],
    solutionParts: [
      loose('chain-reaction-solution-upper', 'plank', 400, 320, { width: 200 }, 15),
      loose('chain-reaction-solution-lower', 'plank', 620, 500, { width: 200 }),
    ],
    solutionLinks: [
      { id: 'chain-reaction-solution-wire', type: 'wire', fromId: 'chain-reaction-switch', toId: 'chain-reaction-motor' },
      { id: 'chain-reaction-solution-belt', type: 'belt', fromId: 'chain-reaction-motor', toId: 'chain-reaction-conv' },
    ],
  },
  {
    id: 13,
    act: 3,
    title: 'MAGNETIC SORT',
    slug: 'magnetic-sort',
    autoResetAfter: 7,
    objectives: [
      { kind: 'triggered', label: 'Trapdoor open', targets: ['magnetic-sort-trap'] },
      { kind: 'route', label: 'Rubber on plank', mover: 'rubber_ball', targets: ['plank'] },
      { kind: 'filled', label: 'Rubber ball', targets: ['magnetic-sort-basket'] },
    ],
    goalDescription: 'Open the trapdoor and guide the rubber ball down a plank into the basket.',
    hints: [
      'Separate the two loads before they reach the lower landing.',
      'Pull the steel ball to the left, wire the trip switch to the trapdoor and build a landing ramp.',
    ],
    icon: 'magnet',
    signalPorts: { fixed: ['magnetic-sort-switch', 'magnetic-sort-trap'] },
    parts: [
      part('magnetic-sort-steel', 'steel_ball', 540, 140),
      part('magnetic-sort-rubber', 'rubber_ball', 540, 250),
      part('magnetic-sort-shelf', 'plank', 300, 590, { width: 160 }),
      part('magnetic-sort-switch', 'switch', 300, 560),
      part('magnetic-sort-trap', 'trapdoor', 540, 400),
      part('magnetic-sort-basket', 'basket', 810, 600, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    linkInventory: { wire: 1 },
    inventory: [
      { type: 'magnet', count: 1, props: { power: 0.6 } },
      { type: 'plank', count: 1, props: { width: 200 } },
    ],
    solutionParts: [
      loose('magnetic-sort-solution-mag', 'magnet', 380, 260, { power: 0.6 }),
      loose('magnetic-sort-solution-pl', 'plank', 620, 500, { width: 200 }, 15),
    ],
    solutionLinks: [
      { id: 'magnetic-sort-solution-w', type: 'wire', fromId: 'magnetic-sort-switch', toId: 'magnetic-sort-trap' },
    ],
  },
  {
    id: 15,
    act: 3,
    title: 'THE GRAND MACHINE',
    slug: 'the-grand-machine',
    autoResetAfter: 9,
    goalDescription: 'Open the trapdoor and pull the bell behind the barrier.',
    objectives: [
      { kind: 'triggered', label: 'Trapdoor open', targets: ['the-grand-machine-trap'] },
      { kind: 'rung', label: 'Bell', targets: ['the-grand-machine-bell'] },
    ],
    hints: [
      'Pass the motion from a high trigger through a beam into a falling weight.',
      'Launch the rubber ball onto the high trip switch and wire it to the laser. Turn the beam up, build a ramp to the bucket and rope it over the pulley to the bell.',
    ],
    icon: 'bell',
    signalPorts: { fixed: ['the-grand-machine-switch', 'the-grand-machine-laser'] },
    parts: [
      part('the-grand-machine-rubber', 'rubber_ball', 180, 220),
      part('the-grand-machine-switch', 'switch', 480, 200),
      part('the-grand-machine-laser', 'laser', 280, 540, { initiallyPowered: false }),
      part('the-grand-machine-sensor', 'sensor', 640, 240),
      part('the-grand-machine-trap', 'trapdoor', 800, 250),
      part('the-grand-machine-steel', 'steel_ball', 800, 210),
      part('the-grand-machine-pulley', 'pulley', 984, 140),
      part('the-grand-machine-bucket', 'bucket', 960, 540),
      part('the-grand-machine-bell', 'bell', 1100, 400, { requiresPull: true }),
      part('the-grand-machine-guard', 'plank', 1020, 400, { width: 240 }, 90),
      part('the-grand-machine-divider', 'plank', 710, 410, { width: 500 }, 90),
    ],
    links: [
      { id: 'the-grand-machine-w2', type: 'wire', fromId: 'the-grand-machine-sensor', toId: 'the-grand-machine-trap' },
    ],
    linkInventory: { rope: 1, wire: 1 },
    inventory: [
      { type: 'spring', count: 1 },
      { type: 'mirror', count: 1 },
      { type: 'plank', count: 1, props: { width: 160 } },
    ],
    solutionParts: [
      loose('the-grand-machine-solution-sp', 'spring', 180, 480, undefined, 15),
      loose('the-grand-machine-solution-m1', 'mirror', 640, 540, undefined, -45),
      loose('the-grand-machine-solution-ramp', 'plank', 840, 360, { width: 160 }, 15),
    ],
    solutionLinks: [
      { id: 'the-grand-machine-solution-w1', type: 'wire', fromId: 'the-grand-machine-switch', toId: 'the-grand-machine-laser' },
      { id: 'the-grand-machine-r1', type: 'rope', fromId: 'the-grand-machine-bucket', toId: 'the-grand-machine-bell', viaId: 'the-grand-machine-pulley' },
    ],
  },

  ...MACHINE_LEVELS,
  ...MASTER_LEVELS,
  ...GRAVITY_LEVELS,
  ...MISCHIEF_LEVELS,
  ...POWER_LEVELS,
  ...SPARKS_LEVELS,
  ...ANIMAL_LEVELS,
  ...CLOCKWORK_LEVELS,
];

const levelSets = [CAMPAIGN_LEVELS, CHALLENGE_LEVELS];
export const ALL_LEVELS = levelSets.flat();

export function levelNumber(id: number): number {
  const index = ALL_LEVELS.findIndex(level => level.id === id);
  if (index < 0) throw new RangeError(`Unknown puzzle save ID ${id}`);
  return index + 1;
}

// Finishing a set returns to the picker. Save IDs stay independent of display order.
export function nextInSet(level: LevelDefinition): LevelDefinition | undefined {
  const set = levelSets.find(group => group.includes(level));
  return set?.[set.indexOf(level) + 1];
}

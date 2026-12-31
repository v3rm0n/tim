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
    subtitle: 'Gravity & Ramps',
    goalDescription: 'Get the steel ball into the basket.',
    hint: 'Match the slope of the starting ramp. Leave a small drop between the two planks.',
    icon: 'plank',
    parts: [
      part('l1_shelf', 'plank', 260, 240, { width: 220 }, 15),
      part('l1_ball', 'steel_ball', 190, 185),
      part('l1_basket', 'basket', 940, 560),
    ],
    links: [],
    inventory: [{ type: 'plank', count: 2, props: { width: 220 } }],
    solutionParts: [
      loose('s1_p1', 'plank', 520, 340, { width: 220 }, 15),
      loose('s1_p2', 'plank', 700, 440, { width: 220 }, 15),
    ],
  },
  {
    id: 2,
    act: 1,
    title: 'DOMINO EFFECT',
    subtitle: 'Chain Momentum',
    goalDescription: 'Catch the rubber ball in the basket.',
    hint: 'Bridge the steel ball onto the domino shelf using the birch plank.',
    icon: 'domino',
    parts: [
      part('l2_top', 'plank', 220, 220, { width: 180 }, 15),
      part('l2_steel', 'steel_ball', 165, 170),
      part('l2_mid', 'plank', 640, 360, { width: 320 }),
      part('l2_d1', 'domino', 550, 318),
      part('l2_d2', 'domino', 590, 318),
      part('l2_d3', 'domino', 630, 318),
      part('l2_d4', 'domino', 670, 318),
      part('l2_rubber', 'rubber_ball', 725, 330),
      part('l2_basket', 'basket', 890, 560, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    inventory: [{ type: 'plank', count: 1, props: { width: 200 } }],
    solutionParts: [
      loose('s2_p1', 'plank', 400, 320, { width: 200 }, 15),
    ],
  },
  {
    id: 3,
    act: 1,
    title: 'SPRING FLING',
    subtitle: 'Elastic Rebound',
    goalDescription: 'Get the rubber ball into the basket beyond the wall.',
    hint: 'Tilt the spring one step clockwise. Try moving it up or down to change the arc.',
    icon: 'spring',
    parts: [
      part('l3_ball', 'rubber_ball', 320, 220),
      part('l3_wall', 'plank', 580, 500, { width: 220 }, 90),
      part('l3_basket', 'basket', 850, 550),
    ],
    links: [],
    inventory: [
      { type: 'spring', count: 1 },
      { type: 'plank', count: 1, props: { width: 180 } },
    ],
    solutionParts: [
      loose('s3_sp', 'spring', 320, 540, undefined, 15),
    ],
  },
  {
    id: 4,
    act: 1,
    title: 'SEESAW LAUNCH',
    subtitle: 'Leverage & Impulse',
    goalDescription: 'Ring the high bell with the rubber ball.',
    hint: 'Drop the heavy steel bowling ball onto the left end of the seesaw to catapult the rubber ball.',
    icon: 'seesaw',
    parts: [
      part('l4_seesaw', 'seesaw', 540, 540),
      part('l4_rubber', 'rubber_ball', 615, 495),
      part('l4_bell', 'bell', 830, 170, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    inventory: [
      { type: 'steel_ball', count: 1 },
      { type: 'plank', count: 1, props: { width: 160 } },
    ],
    solutionParts: [
      loose('s4_sb', 'steel_ball', 460, 200),
    ],
  },
  {
    id: 5,
    act: 1,
    title: 'CURVED DESCENT',
    subtitle: 'Smooth Redirection',
    goalDescription: 'Catch the falling steel ball in the basket.',
    hint: 'Catch the drop in the curve. Use the plank to bridge the gap from the lip to the long ramp.',
    icon: 'chute',
    parts: [
      part('l5_ball', 'steel_ball', 260, 160),
      part('l5_wall', 'plank', 380, 200, { width: 180 }, 90),
      part('l5_shelf', 'plank', 640, 520, { width: 260 }, 15),
      part('l5_basket', 'basket', 900, 600),
    ],
    links: [],
    inventory: [
      { type: 'chute', count: 1 },
      { type: 'plank', count: 1, props: { width: 180 } },
    ],
    solutionParts: [
      loose('s5_ch', 'chute', 280, 340),
      loose('s5_pl', 'plank', 400, 440, { width: 180 }, 15),
    ],
  },

  // =========================================================================
  // ACT 02 · POWER & FORCES (Levels 06–10)
  // =========================================================================
  {
    id: 6,
    act: 2,
    title: 'BELT DRIVE',
    subtitle: 'Torque & Conveyors',
    goalDescription: 'Get the steel ball into the basket on the far right.',
    hint: 'Drop the motor below the conveyor. Tap Belt, then tap the conveyor. Place a gentle ramp just beyond its right roller.',
    icon: 'motor',
    parts: [
      part('l6_ball', 'steel_ball', 460, 240),
      part('l6_conv', 'conveyor', 540, 360, { width: 240 }),
      part('l6_basket', 'basket', 1020, 550),
    ],
    links: [],
    inventory: [{ type: 'motor', count: 1 }, { type: 'plank', count: 1, props: { width: 180 } }],
    solutionParts: [
      loose('s6_ramp', 'plank', 780, 400, { width: 180 }, 15),
      loose('s6_m', 'motor', 420, 500),
    ],
    solutionLinks: [
      { id: 'sl6_b', type: 'belt', fromId: 's6_m', toId: 'l6_conv' },
    ],
  },
  {
    id: 8,
    act: 2,
    title: 'UP & AWAY',
    subtitle: 'Airflow & Buoyancy',
    goalDescription: 'Ring the brass bell with the balloon.',
    hint: 'Place the desk fan on the left blowing right to push the rising balloon clear of the shelf.',
    icon: 'balloon',
    parts: [
      part('l8_balloon', 'balloon', 300, 560),
      part('l8_shelf', 'plank', 340, 340, { width: 260 }),
      part('l8_bell', 'bell', 740, 180),
    ],
    links: [],
    inventory: [
      { type: 'fan', count: 1 },
      { type: 'plank', count: 1, props: { width: 160 } },
    ],
    solutionParts: [
      loose('s8_fan', 'fan', 160, 460),
    ],
  },
  {
    id: 9,
    act: 2,
    title: 'MAGNETIC SHIFT',
    subtitle: 'Selective Attraction',
    goalDescription: 'Get the steel ball into the basket across the gap.',
    hint: 'Pull steel to the right from above. Try a level plank just beyond the chute to carry the ball over the gap.',
    icon: 'magnet',
    parts: [
      part('l9_ball', 'steel_ball', 380, 150),
      part('l9_chute', 'chute', 500, 420),
      part('l9_basket', 'basket', 880, 570),
    ],
    links: [],
    inventory: [
      { type: 'magnet', count: 1, props: { power: 0.6 } },
      { type: 'plank', count: 1, props: { width: 160 } },
    ],
    solutionParts: [
      loose('s9_bridge', 'plank', 680, 500, { width: 160 }),
      loose('s9_mag', 'magnet', 540, 200, { power: 0.6 }),
    ],
  },
  {
    id: 12,
    act: 2,
    title: 'TRAPDOOR RELEASE',
    subtitle: 'Switches & Gates',
    goalDescription: 'Catch the steel ball in the basket below.',
    hint: 'Tap the switch, then the trapdoor to connect them. A gentle rightward slope will carry the rubber ball across.',
    icon: 'switch',
    parts: [
      part('l12_rubber', 'rubber_ball', 220, 200),
      part('l12_swshelf', 'plank', 640, 590, { width: 160 }),
      part('l12_switch', 'switch', 640, 560),
      part('l12_trap', 'trapdoor', 860, 260),
      part('l12_steel', 'steel_ball', 860, 220),
      part('l12_basket', 'basket', 880, 560, { acceptBall: 'steel_ball' }),
    ],
    links: [],
    solutionLinks: [
      { id: 'l12_w', type: 'wire', fromId: 'l12_switch', toId: 'l12_trap' },
    ],
    inventory: [{ type: 'plank', count: 2, props: { width: 200 } }],
    solutionParts: [
      loose('s12_p1', 'plank', 280, 340, { width: 200 }, 15),
      loose('s12_p2', 'plank', 480, 460, { width: 200 }, 15),
    ],
  },
  {
    id: 10,
    act: 2,
    title: 'COUNTERWEIGHT',
    subtitle: 'Pulleys & Buckets',
    goalDescription: 'Get the rubber ball into the basket on the left.',
    hint: 'Tap the bucket, the pulley, then the trapdoor. Extend the ramp down to the left.',
    icon: 'bucket',
    parts: [
      part('l10_trap', 'trapdoor', 300, 280),
      part('l10_goalball', 'rubber_ball', 300, 245),
      part('l10_basket', 'basket', 300, 560, { acceptBall: 'rubber_ball' }),
      part('l10_pulley', 'pulley', 476, 140),
      part('l10_bucket', 'bucket', 500, 560),
      part('l10_steel', 'steel_ball', 940, 190),
      part('l10_top', 'plank', 940, 250, { width: 140 }, -15),
    ],
    links: [],
    solutionLinks: [
      { id: 'l10_rope', type: 'rope', fromId: 'l10_bucket', toId: 'l10_trap', viaId: 'l10_pulley' },
    ],
    inventory: [{ type: 'plank', count: 1, props: { width: 200 } }],
    solutionParts: [
      loose('s10_pl', 'plank', 780, 320, { width: 200 }, -15),
    ],
  },

  // =========================================================================
  // ACT 03 · TRIGGERS & PRECISION (Levels 11–15)
  // =========================================================================
  {
    id: 14,
    act: 3,
    title: 'LASER GATE',
    subtitle: 'Optical Power',
    goalDescription: 'Get the balloon to ring the high bell.',
    hint: 'Turn the beam down onto the sensor. Wire the sensor to your fan and aim below the shelf.',
    icon: 'sensor',
    parts: [
      part('l14_laser', 'laser', 200, 200),
      part('l14_sensor', 'sensor', 460, 360),
      part('l14_balloon', 'balloon', 460, 560),
      part('l14_blocker', 'plank', 480, 420, { width: 180 }),
      part('l14_bell', 'bell', 880, 180, { acceptBall: 'balloon' }),
    ],
    links: [],
    inventory: [{ type: 'mirror', count: 1 }, { type: 'fan', count: 1, props: { initiallyPowered: false } }],
    solutionParts: [
      loose('s14_fan', 'fan', 320, 520, { initiallyPowered: false }),
      loose('s14_m1', 'mirror', 460, 200, undefined, 45),
    ],
    solutionLinks: [
      { id: 's14_w', type: 'wire', fromId: 'l14_sensor', toId: 's14_fan' },
    ],
  },
  {
    id: 11,
    act: 3,
    title: 'LIGHT BOUNCE',
    subtitle: 'Optics & Mirrors',
    goalDescription: 'Ring the bell and keep the sensor lit for one second.',
    objectives: [
      { kind: 'triggered', label: 'Sensor', targets: ['l11_sensor'], holdFor: 1 },
      { kind: 'rung', label: 'Bell', targets: ['l11_bell'] },
    ],
    hint: 'Aim high over the first wall, down the middle channel, then right under the second wall.',
    icon: 'laser',
    parts: [
      part('l11_low', 'plank', 460, 460, { width: 440 }, 90),
      part('l11_high', 'plank', 780, 240, { width: 400 }, 90),
      part('l11_laser', 'laser', 240, 500, undefined, -90),
      part('l11_sensor', 'sensor', 880, 500),
      part('l11_bell', 'bell', 1020, 420),
    ],
    links: [
      { id: 'l11_wire', type: 'wire', fromId: 'l11_sensor', toId: 'l11_bell' },
    ],
    inventory: [{ type: 'mirror', count: 3 }],
    solutionParts: [
      loose('s11_m1', 'mirror', 240, 180, undefined, -45),
      loose('s11_m2', 'mirror', 620, 180, undefined, 45),
      loose('s11_m3', 'mirror', 620, 500, undefined, 45),
    ],
  },
  {
    id: 7,
    act: 3,
    title: 'CHAIN REACTION',
    subtitle: 'Momentum & Power',
    goalDescription: 'Catch the rubber ball in the basket on the left.',
    hint: 'Complete the upper ramp. Wire the switch to the motor, belt it to the conveyor and catch the ball on its way left.',
    icon: 'conveyor',
    parts: [
      part('l7_top', 'plank', 220, 220, { width: 180 }, 15),
      part('l7_steel', 'steel_ball', 165, 170),
      part('l7_domshelf', 'plank', 590, 360, { width: 220 }),
      part('l7_d1', 'domino', 550, 318),
      part('l7_d2', 'domino', 590, 318),
      part('l7_d3', 'domino', 630, 318),
      part('l7_d4', 'domino', 670, 318),
      part('l7_switch', 'switch', 740, 390),
      { ...part('l7_motor', 'motor', 1040, 270, { initiallyPowered: false }), flipped: true },
      part('l7_conv', 'conveyor', 880, 480, { width: 240 }),
      part('l7_rubber', 'rubber_ball', 950, 420),
      part('l7_basket', 'basket', 420, 600, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    inventory: [{ type: 'plank', count: 2, props: { width: 200 } }],
    solutionParts: [
      loose('s7_upper', 'plank', 400, 320, { width: 200 }, 15),
      loose('s7_lower', 'plank', 620, 500, { width: 200 }),
    ],
    solutionLinks: [
      { id: 's7_wire', type: 'wire', fromId: 'l7_switch', toId: 'l7_motor' },
      { id: 's7_belt', type: 'belt', fromId: 'l7_motor', toId: 'l7_conv' },
    ],
  },
  {
    id: 13,
    act: 3,
    title: 'MAGNETIC SORT',
    objectives: [
      { kind: 'triggered', label: 'Gate open', targets: ['l13_trap'] },
      { kind: 'filled', label: 'Terracotta', targets: ['l13_basket'] },
    ],
    subtitle: 'Steel & Rubber',
    goalDescription: 'Open the trapdoor and catch the rubber ball in the basket.',
    hint: 'Pull steel to the left, wire the switch to the gate and build a landing ramp.',
    icon: 'magnet',
    parts: [
      part('l13_steel', 'steel_ball', 540, 140),
      part('l13_rubber', 'rubber_ball', 540, 250),
      part('l13_shelf', 'plank', 300, 590, { width: 160 }),
      part('l13_switch', 'switch', 300, 560),
      part('l13_trap', 'trapdoor', 540, 400),
      part('l13_basket', 'basket', 780, 600, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    inventory: [
      { type: 'magnet', count: 1, props: { power: 0.6 } },
      { type: 'plank', count: 1, props: { width: 200 } },
    ],
    solutionParts: [
      loose('s13_mag', 'magnet', 380, 260, { power: 0.6 }),
      loose('s13_pl', 'plank', 620, 520, { width: 200 }, 15),
    ],
    solutionLinks: [
      { id: 's13_w', type: 'wire', fromId: 'l13_switch', toId: 'l13_trap' },
    ],
  },
  {
    id: 15,
    act: 3,
    title: 'THE GRAND MACHINE',
    subtitle: 'Act III Finale',
    goalDescription: 'Ring the bell behind the barrier.',
    hint: 'Launch rubber onto the high switch and wire it to the laser. Turn the beam up, build a ramp to the bucket and rope it over the pulley to the bell.',
    icon: 'bell',
    parts: [
      part('l15_rubber', 'rubber_ball', 180, 220),
      part('l15_switch', 'switch', 480, 200),
      part('l15_laser', 'laser', 280, 540, { initiallyPowered: false }),
      part('l15_sensor', 'sensor', 640, 240),
      part('l15_trap', 'trapdoor', 800, 250),
      part('l15_steel', 'steel_ball', 800, 210),
      part('l15_pulley', 'pulley', 984, 140),
      part('l15_bucket', 'bucket', 960, 540),
      part('l15_bell', 'bell', 1100, 400, { requiresPull: true }),
      part('l15_guard', 'plank', 1020, 400, { width: 240 }, 90),
      part('l15_divider', 'plank', 710, 410, { width: 500 }, 90),
    ],
    links: [
      { id: 'l15_w2', type: 'wire', fromId: 'l15_sensor', toId: 'l15_trap' },
    ],
    inventory: [
      { type: 'spring', count: 1 },
      { type: 'mirror', count: 1 },
      { type: 'plank', count: 1, props: { width: 160 } },
    ],
    solutionParts: [
      loose('s15_sp', 'spring', 180, 480, undefined, 15),
      loose('s15_m1', 'mirror', 640, 540, undefined, -45),
      loose('s15_ramp', 'plank', 840, 360, { width: 160 }, 15),
    ],
    solutionLinks: [
      { id: 's15_w1', type: 'wire', fromId: 'l15_switch', toId: 'l15_laser' },
      { id: 'l15_r1', type: 'rope', fromId: 'l15_bucket', toId: 'l15_bell', viaId: 'l15_pulley' },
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

// Finishing a set returns to the picker. Save IDs stay independent of display order.
export function nextInSet(level: LevelDefinition): LevelDefinition | undefined {
  const set = levelSets.find(group => group.includes(level));
  return set?.[set.indexOf(level) + 1];
}

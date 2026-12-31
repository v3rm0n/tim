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

const deg = (d: number) => (d * Math.PI) / 180;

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
    goalDescription: 'Build a path to the basket. Use the curved arrows to tilt each plank.',
    hint: 'Match the slope of the starting ramp. Leave a small drop between the two planks.',
    icon: 'plank',
    parts: [
      { id: 'l1_shelf', type: 'plank', x: 260, y: 240, angle: deg(15), flipped: false, locked: true, props: { width: 220 } },
      { id: 'l1_ball', type: 'steel_ball', x: 190, y: 185, angle: 0, flipped: false, locked: true },
      { id: 'l1_basket', type: 'basket', x: 940, y: 560, angle: 0, flipped: false, locked: true },
    ],
    links: [],
    inventory: [{ type: 'plank', count: 2, props: { width: 220 } }],
    solutionParts: [
      { id: 's1_p1', type: 'plank', x: 520, y: 340, angle: deg(15), flipped: false, locked: false, props: { width: 220 } },
      { id: 's1_p2', type: 'plank', x: 700, y: 440, angle: deg(15), flipped: false, locked: false, props: { width: 220 } },
    ],
  },
  {
    id: 2,
    act: 1,
    title: 'DOMINO EFFECT',
    subtitle: 'Chain Momentum',
    goalDescription: 'Topple the domino row to knock the terracotta ball into the basket.',
    hint: 'Bridge the steel ball onto the domino shelf using the birch plank.',
    icon: 'domino',
    parts: [
      { id: 'l2_top', type: 'plank', x: 220, y: 220, angle: deg(15), flipped: false, locked: true, props: { width: 180 } },
      { id: 'l2_steel', type: 'steel_ball', x: 165, y: 170, angle: 0, flipped: false, locked: true },
      { id: 'l2_mid', type: 'plank', x: 640, y: 360, angle: 0, flipped: false, locked: true, props: { width: 320 } },
      { id: 'l2_d1', type: 'domino', x: 550, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l2_d2', type: 'domino', x: 590, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l2_d3', type: 'domino', x: 630, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l2_d4', type: 'domino', x: 670, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l2_rubber', type: 'rubber_ball', x: 725, y: 330, angle: 0, flipped: false, locked: true },
      { id: 'l2_basket', type: 'basket', x: 890, y: 560, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
    ],
    links: [],
    inventory: [{ type: 'plank', count: 1, props: { width: 200 } }],
    solutionParts: [
      { id: 's2_p1', type: 'plank', x: 400, y: 320, angle: deg(15), flipped: false, locked: false, props: { width: 200 } },
    ],
  },
  {
    id: 3,
    act: 1,
    title: 'SPRING FLING',
    subtitle: 'Elastic Rebound',
    goalDescription: 'Bounce the rubber ball over the center wall into the basket.',
    hint: 'Tilt the spring one step clockwise. Try moving it up or down to change the arc.',
    icon: 'spring',
    parts: [
      { id: 'l3_ball', type: 'rubber_ball', x: 320, y: 220, angle: 0, flipped: false, locked: true },
      { id: 'l3_wall', type: 'plank', x: 580, y: 500, angle: deg(90), flipped: false, locked: true, props: { width: 220 } },
      { id: 'l3_basket', type: 'basket', x: 850, y: 550, angle: 0, flipped: false, locked: true },
    ],
    links: [],
    inventory: [
      { type: 'spring', count: 1 },
      { type: 'plank', count: 1, props: { width: 180 } },
    ],
    solutionParts: [
      { id: 's3_sp', type: 'spring', x: 320, y: 540, angle: deg(15), flipped: false, locked: false },
    ],
  },
  {
    id: 4,
    act: 1,
    title: 'SEESAW LAUNCH',
    subtitle: 'Leverage & Impulse',
    goalDescription: 'Launch the terracotta ball upward to ring the brass goal bell.',
    hint: 'Drop the heavy steel bowling ball onto the left end of the seesaw to catapult the rubber ball.',
    icon: 'seesaw',
    parts: [
      { id: 'l4_seesaw', type: 'seesaw', x: 540, y: 540, angle: 0, flipped: false, locked: true },
      { id: 'l4_rubber', type: 'rubber_ball', x: 615, y: 495, angle: 0, flipped: false, locked: true },
      { id: 'l4_bell', type: 'bell', x: 830, y: 170, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
    ],
    links: [],
    inventory: [
      { type: 'steel_ball', count: 1 },
      { type: 'plank', count: 1, props: { width: 160 } },
    ],
    solutionParts: [
      { id: 's4_sb', type: 'steel_ball', x: 460, y: 200, angle: 0, flipped: false, locked: false },
    ],
  },
  {
    id: 5,
    act: 1,
    title: 'CURVED DESCENT',
    subtitle: 'Smooth Redirection',
    goalDescription: 'Redirect the falling steel ball cleanly into the basket on the right.',
    hint: 'Catch the drop in the curve. Use the plank to bridge the gap from the lip to the long ramp.',
    icon: 'chute',
    parts: [
      { id: 'l5_ball', type: 'steel_ball', x: 260, y: 160, angle: 0, flipped: false, locked: true },
      { id: 'l5_wall', type: 'plank', x: 380, y: 200, angle: deg(90), flipped: false, locked: true, props: { width: 180 } },
      { id: 'l5_shelf', type: 'plank', x: 640, y: 520, angle: deg(15), flipped: false, locked: true, props: { width: 260 } },
      { id: 'l5_basket', type: 'basket', x: 900, y: 600, angle: 0, flipped: false, locked: true },
    ],
    links: [],
    inventory: [
      { type: 'chute', count: 1 },
      { type: 'plank', count: 1, props: { width: 180 } },
    ],
    solutionParts: [
      { id: 's5_ch', type: 'chute', x: 280, y: 340, angle: 0, flipped: false, locked: false },
      { id: 's5_pl', type: 'plank', x: 400, y: 440, angle: deg(15), flipped: false, locked: false, props: { width: 180 } },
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
    goalDescription: 'Drive the conveyor and bridge the gap to catch steel in the basket.',
    hint: 'Drop the motor below the conveyor. Tap Belt, then tap the conveyor. Place a gentle ramp just beyond its right roller.',
    icon: 'motor',
    parts: [
      { id: 'l6_ball', type: 'steel_ball', x: 460, y: 240, angle: 0, flipped: false, locked: true },
      { id: 'l6_conv', type: 'conveyor', x: 540, y: 360, angle: 0, flipped: false, locked: true, props: { width: 240 } },
      { id: 'l6_basket', type: 'basket', x: 1020, y: 550, angle: 0, flipped: false, locked: true },
    ],
    links: [],
    inventory: [{ type: 'motor', count: 1 }, { type: 'plank', count: 1, props: { width: 180 } }],
    solutionParts: [
      { id: 's6_ramp', type: 'plank', x: 780, y: 400, angle: deg(15), flipped: false, locked: false, props: { width: 180 } },
      { id: 's6_m', type: 'motor', x: 420, y: 500, angle: 0, flipped: false, locked: false },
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
    goalDescription: 'Steer the rising coral balloon around the overhang to ring the brass bell.',
    hint: 'Place the desk fan on the left blowing right to push the rising balloon clear of the shelf.',
    icon: 'balloon',
    parts: [
      { id: 'l8_balloon', type: 'balloon', x: 300, y: 560, angle: 0, flipped: false, locked: true },
      { id: 'l8_shelf', type: 'plank', x: 340, y: 340, angle: 0, flipped: false, locked: true, props: { width: 260 } },
      { id: 'l8_bell', type: 'bell', x: 740, y: 180, angle: 0, flipped: false, locked: true },
    ],
    links: [],
    inventory: [
      { type: 'fan', count: 1 },
      { type: 'plank', count: 1, props: { width: 160 } },
    ],
    solutionParts: [
      { id: 's8_fan', type: 'fan', x: 160, y: 460, angle: 0, flipped: false, locked: false },
    ],
  },
  {
    id: 9,
    act: 2,
    title: 'MAGNETIC SHIFT',
    subtitle: 'Selective Attraction',
    goalDescription: 'Use magnetic attraction to guide the steel ball across the gap to the basket.',
    hint: 'Pull steel to the right from above. Try a level plank just beyond the chute to carry the ball over the gap.',
    icon: 'magnet',
    parts: [
      { id: 'l9_ball', type: 'steel_ball', x: 380, y: 150, angle: 0, flipped: false, locked: true },
      { id: 'l9_chute', type: 'chute', x: 500, y: 420, angle: 0, flipped: false, locked: true },
      { id: 'l9_basket', type: 'basket', x: 880, y: 570, angle: 0, flipped: false, locked: true },
    ],
    links: [],
    inventory: [
      { type: 'magnet', count: 1, props: { power: 0.6 } },
      { type: 'plank', count: 1, props: { width: 160 } },
    ],
    solutionParts: [
      { id: 's9_bridge', type: 'plank', x: 680, y: 500, angle: 0, flipped: false, locked: false, props: { width: 160 } },
      { id: 's9_mag', type: 'magnet', x: 540, y: 200, angle: 0, flipped: false, locked: false, props: { power: 0.6 } },
    ],
  },
  {
    id: 12,
    act: 2,
    title: 'TRAPDOOR RELEASE',
    subtitle: 'Switches & Gates',
    goalDescription: 'Wire the switch to the trapdoor. Use the rubber ball to release the steel ball.',
    hint: 'Tap the switch, then the trapdoor to connect them. A gentle rightward slope will carry the rubber ball across.',
    icon: 'switch',
    parts: [
      { id: 'l12_rubber', type: 'rubber_ball', x: 220, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l12_swshelf', type: 'plank', x: 640, y: 590, angle: 0, flipped: false, locked: true, props: { width: 160 } },
      { id: 'l12_switch', type: 'switch', x: 640, y: 560, angle: 0, flipped: false, locked: true },
      { id: 'l12_trap', type: 'trapdoor', x: 860, y: 260, angle: 0, flipped: false, locked: true },
      { id: 'l12_steel', type: 'steel_ball', x: 860, y: 220, angle: 0, flipped: false, locked: true },
      { id: 'l12_basket', type: 'basket', x: 880, y: 560, angle: 0, flipped: false, locked: true, props: { acceptBall: 'steel_ball' } },
    ],
    links: [],
    solutionLinks: [
      { id: 'l12_w', type: 'wire', fromId: 'l12_switch', toId: 'l12_trap' },
    ],
    inventory: [{ type: 'plank', count: 2, props: { width: 200 } }],
    solutionParts: [
      { id: 's12_p1', type: 'plank', x: 280, y: 340, angle: deg(15), flipped: false, locked: false, props: { width: 200 } },
      { id: 's12_p2', type: 'plank', x: 480, y: 460, angle: deg(15), flipped: false, locked: false, props: { width: 200 } },
    ],
  },
  {
    id: 10,
    act: 2,
    title: 'COUNTERWEIGHT',
    subtitle: 'Pulleys & Buckets',
    goalDescription: 'Connect the bucket to the trapdoor. Use steel to release the terracotta ball.',
    hint: 'Tap the bucket, the pulley, then the trapdoor. Extend the ramp down to the left.',
    icon: 'bucket',
    parts: [
      { id: 'l10_trap', type: 'trapdoor', x: 300, y: 280, angle: 0, flipped: false, locked: true },
      { id: 'l10_goalball', type: 'rubber_ball', x: 300, y: 245, angle: 0, flipped: false, locked: true },
      { id: 'l10_basket', type: 'basket', x: 300, y: 560, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
      { id: 'l10_pulley', type: 'pulley', x: 476, y: 140, angle: 0, flipped: false, locked: true },
      { id: 'l10_bucket', type: 'bucket', x: 500, y: 560, angle: 0, flipped: false, locked: true },
      { id: 'l10_steel', type: 'steel_ball', x: 940, y: 190, angle: 0, flipped: false, locked: true },
      { id: 'l10_top', type: 'plank', x: 940, y: 250, angle: deg(-15), flipped: false, locked: true, props: { width: 140 } },
    ],
    links: [],
    solutionLinks: [
      { id: 'l10_rope', type: 'rope', fromId: 'l10_bucket', toId: 'l10_trap', viaId: 'l10_pulley' },
    ],
    inventory: [{ type: 'plank', count: 1, props: { width: 200 } }],
    solutionParts: [
      { id: 's10_pl', type: 'plank', x: 780, y: 320, angle: deg(-15), flipped: false, locked: false, props: { width: 200 } },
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
    goalDescription: 'Use the laser to start a fan and blow the balloon past the shelf to the bell.',
    hint: 'Turn the beam down onto the sensor. Wire the sensor to your fan and aim below the shelf.',
    icon: 'sensor',
    parts: [
      { id: 'l14_laser', type: 'laser', x: 200, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l14_sensor', type: 'sensor', x: 460, y: 360, angle: 0, flipped: false, locked: true },
      { id: 'l14_balloon', type: 'balloon', x: 460, y: 560, angle: 0, flipped: false, locked: true },
      { id: 'l14_blocker', type: 'plank', x: 480, y: 420, angle: 0, flipped: false, locked: true, props: { width: 180 } },
      { id: 'l14_bell', type: 'bell', x: 880, y: 180, angle: 0, flipped: false, locked: true, props: { acceptBall: 'balloon' } },
    ],
    links: [],
    inventory: [{ type: 'mirror', count: 1 }, { type: 'fan', count: 1, props: { initiallyPowered: false } }],
    solutionParts: [
      { id: 's14_fan', type: 'fan', x: 320, y: 520, angle: 0, flipped: false, locked: false, props: { initiallyPowered: false } },
      { id: 's14_m1', type: 'mirror', x: 460, y: 200, angle: deg(45), flipped: false, locked: false },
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
    goalDescription: 'Route the beam through both gaps and keep the sensor lit for one second.',
    objectives: [
      { kind: 'triggered', label: 'Sensor', targets: ['l11_sensor'], holdFor: 1 },
      { kind: 'rung', label: 'Bell', targets: ['l11_bell'] },
    ],
    hint: 'Aim high over the first wall, down the middle channel, then right under the second wall.',
    icon: 'laser',
    parts: [
      { id: 'l11_low', type: 'plank', x: 460, y: 460, angle: deg(90), flipped: false, locked: true, props: { width: 440 } },
      { id: 'l11_high', type: 'plank', x: 780, y: 240, angle: deg(90), flipped: false, locked: true, props: { width: 400 } },
      { id: 'l11_laser', type: 'laser', x: 240, y: 500, angle: deg(-90), flipped: false, locked: true },
      { id: 'l11_sensor', type: 'sensor', x: 880, y: 500, angle: 0, flipped: false, locked: true },
      { id: 'l11_bell', type: 'bell', x: 1020, y: 420, angle: 0, flipped: false, locked: true },
    ],
    links: [
      { id: 'l11_wire', type: 'wire', fromId: 'l11_sensor', toId: 'l11_bell' },
    ],
    inventory: [{ type: 'mirror', count: 3 }],
    solutionParts: [
      { id: 's11_m1', type: 'mirror', x: 240, y: 180, angle: deg(-45), flipped: false, locked: false },
      { id: 's11_m2', type: 'mirror', x: 620, y: 180, angle: deg(45), flipped: false, locked: false },
      { id: 's11_m3', type: 'mirror', x: 620, y: 500, angle: deg(45), flipped: false, locked: false },
    ],
  },
  {
    id: 7,
    act: 3,
    title: 'CHAIN REACTION',
    subtitle: 'Momentum & Power',
    goalDescription: 'Start the conveyor with the domino row and deliver the terracotta ball to the basket.',
    hint: 'Complete the upper ramp. Wire the switch to the motor, belt it to the conveyor and catch the ball on its way left.',
    icon: 'conveyor',
    parts: [
      { id: 'l7_top', type: 'plank', x: 220, y: 220, angle: deg(15), flipped: false, locked: true, props: { width: 180 } },
      { id: 'l7_steel', type: 'steel_ball', x: 165, y: 170, angle: 0, flipped: false, locked: true },
      { id: 'l7_domshelf', type: 'plank', x: 590, y: 360, angle: 0, flipped: false, locked: true, props: { width: 220 } },
      { id: 'l7_d1', type: 'domino', x: 550, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l7_d2', type: 'domino', x: 590, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l7_d3', type: 'domino', x: 630, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l7_d4', type: 'domino', x: 670, y: 318, angle: 0, flipped: false, locked: true },
      { id: 'l7_switch', type: 'switch', x: 740, y: 390, angle: 0, flipped: false, locked: true },
      { id: 'l7_motor', type: 'motor', x: 1040, y: 270, angle: 0, flipped: true, locked: true, props: { initiallyPowered: false } },
      { id: 'l7_conv', type: 'conveyor', x: 880, y: 480, angle: 0, flipped: false, locked: true, props: { width: 240 } },
      { id: 'l7_rubber', type: 'rubber_ball', x: 950, y: 420, angle: 0, flipped: false, locked: true },
      { id: 'l7_basket', type: 'basket', x: 420, y: 600, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
    ],
    links: [],
    inventory: [{ type: 'plank', count: 2, props: { width: 200 } }],
    solutionParts: [
      { id: 's7_upper', type: 'plank', x: 400, y: 320, angle: deg(15), flipped: false, locked: false, props: { width: 200 } },
      { id: 's7_lower', type: 'plank', x: 620, y: 500, angle: 0, flipped: false, locked: false, props: { width: 200 } },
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
    goalDescription: 'Separate the balls. Use steel to release the gate and catch terracotta.',
    hint: 'Pull steel to the left, wire the switch to the gate and build a landing ramp.',
    icon: 'magnet',
    parts: [
      { id: 'l13_steel', type: 'steel_ball', x: 540, y: 140, angle: 0, flipped: false, locked: true },
      { id: 'l13_rubber', type: 'rubber_ball', x: 540, y: 250, angle: 0, flipped: false, locked: true },
      { id: 'l13_shelf', type: 'plank', x: 300, y: 590, angle: 0, flipped: false, locked: true, props: { width: 160 } },
      { id: 'l13_switch', type: 'switch', x: 300, y: 560, angle: 0, flipped: false, locked: true },
      { id: 'l13_trap', type: 'trapdoor', x: 540, y: 400, angle: 0, flipped: false, locked: true },
      { id: 'l13_basket', type: 'basket', x: 780, y: 600, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
    ],
    links: [],
    inventory: [
      { type: 'magnet', count: 1, props: { power: 0.6 } },
      { type: 'plank', count: 1, props: { width: 200 } },
    ],
    solutionParts: [
      { id: 's13_mag', type: 'magnet', x: 380, y: 260, angle: 0, flipped: false, locked: false, props: { power: 0.6 } },
      { id: 's13_pl', type: 'plank', x: 620, y: 520, angle: deg(15), flipped: false, locked: false, props: { width: 200 } },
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
    goalDescription: 'Trigger the laser, release the counterweight and pull the bell rope.',
    hint: 'Launch rubber onto the high switch and wire it to the laser. Turn the beam up, build a ramp to the bucket and rope it over the pulley to the bell.',
    icon: 'bell',
    parts: [
      { id: 'l15_rubber', type: 'rubber_ball', x: 180, y: 220, angle: 0, flipped: false, locked: true },
      { id: 'l15_switch', type: 'switch', x: 480, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l15_laser', type: 'laser', x: 280, y: 540, angle: 0, flipped: false, locked: true, props: { initiallyPowered: false } },
      { id: 'l15_sensor', type: 'sensor', x: 640, y: 240, angle: 0, flipped: false, locked: true },
      { id: 'l15_trap', type: 'trapdoor', x: 800, y: 250, angle: 0, flipped: false, locked: true },
      { id: 'l15_steel', type: 'steel_ball', x: 800, y: 210, angle: 0, flipped: false, locked: true },
      { id: 'l15_pulley', type: 'pulley', x: 984, y: 140, angle: 0, flipped: false, locked: true },
      { id: 'l15_bucket', type: 'bucket', x: 960, y: 540, angle: 0, flipped: false, locked: true },
      { id: 'l15_bell', type: 'bell', x: 1100, y: 400, angle: 0, flipped: false, locked: true, props: { requiresPull: true } },
      { id: 'l15_guard', type: 'plank', x: 1020, y: 400, angle: deg(90), flipped: false, locked: true, props: { width: 240 } },
      { id: 'l15_divider', type: 'plank', x: 710, y: 410, angle: deg(90), flipped: false, locked: true, props: { width: 500 } },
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
      { id: 's15_sp', type: 'spring', x: 180, y: 480, angle: deg(15), flipped: false, locked: false },
      { id: 's15_m1', type: 'mirror', x: 640, y: 540, angle: deg(-45), flipped: false, locked: false },
      { id: 's15_ramp', type: 'plank', x: 840, y: 360, angle: deg(15), flipped: false, locked: false, props: { width: 160 } },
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

import { LevelDefinition } from '../types/game';
import { loose, part } from './builders';

export const MACHINE_LEVELS: LevelDefinition[] = [
  {
    id: 21,
    act: 4,
    title: 'CATCH THE WIND',
    goalDescription: 'Deliver the steel ball to the basket across the workshop.',
    hint: 'Place the windmill in the breeze and belt it to the conveyor. Catch the drop in the chute and bridge the gap with a ramp.',
    icon: 'windmill',
    parts: [
      part('l21_fan', 'fan', 180, 220),
      part('l21_belt', 'conveyor', 400, 300, { width: 240 }),
      part('l21_ball', 'steel_ball', 440, 200),
      part('l21_goal', 'basket', 1100, 600),
    ],
    links: [],
    inventory: [
      { type: 'chute', count: 1 },
      { type: 'windmill', count: 1 },
      { type: 'plank', count: 1, props: { width: 200 } },
    ],
    solutionParts: [
      loose('s21_chute', 'chute', 660, 360),
      loose('s21_ramp', 'plank', 860, 460, { width: 200 }, 15),
      loose('s21_mill', 'windmill', 320, 180),
    ],
    solutionLinks: [
      { id: 's21_drive', type: 'belt', fromId: 's21_mill', toId: 'l21_belt' },
    ],
  },
  {
    id: 22,
    act: 4,
    title: 'MISSING TEETH',
    goalDescription: 'Ring the bell on the left with the rubber ball.',
    hint: 'Each gear contact reverses the drive. Put the seesaw beside the short wall so steel lands on its right end.',
    icon: 'gear',
    parts: [
      part('l22_red', 'rubber_ball', 320, 460),
      part('l22_stop', 'plank', 280, 600, { width: 180 }, 90),
      part('l22_driver', 'motor', 400, 200),
      part('l22_in', 'gear', 660, 200),
      part('l22_out', 'gear', 900, 200),
      part('l22_belt', 'conveyor', 780, 360, { width: 280 }),
      part('l22_ball', 'steel_ball', 720, 300),
      part('l22_goal', 'bell', 280, 260, { acceptBall: 'rubber_ball' }),
    ],
    links: [
      { id: 'l22_input_belt', type: 'belt', fromId: 'l22_driver', toId: 'l22_in' },
      { id: 'l22_output_belt', type: 'belt', fromId: 'l22_out', toId: 'l22_belt' },
    ],
    inventory: [
      { type: 'gear', count: 2 },
      { type: 'seesaw', count: 1 },
    ],
    solutionParts: [
      loose('s22_mid1', 'gear', 740, 200),
      loose('s22_mid2', 'gear', 820, 200),
      loose('s22_beam', 'seesaw', 400, 600),
    ],
  },
  {
    id: 23,
    act: 4,
    title: 'SNIP & SPRING',
    goalDescription: 'Free the seesaw and ring the bell with the rubber ball.',
    hint: 'Put the blades across the rope for a green dot. Drop steel on a red handle. Aim the spring where terracotta rolls off the beam.',
    objectives: [
      { kind: 'released', label: 'Beam free', targets: ['l23_beam'] },
      { kind: 'rung', label: 'Bell', targets: ['l23_goal'] },
    ],
    icon: 'scissors',
    parts: [
      part('l23_anchor', 'eye_hook', 260, 620),
      part('l23_beam', 'seesaw', 348, 340),
      part('l23_load', 'rubber_ball', 396, 294),
      part('l23_wall', 'plank', 680, 500, { width: 240 }, 90),
      part('l23_goal', 'bell', 820, 340, { acceptBall: 'rubber_ball' }),
    ],
    links: [
      { id: 'l23_rope', type: 'rope', fromId: 'l23_anchor', toId: 'l23_beam', toSide: -1 },
    ],
    inventory: [
      { type: 'steel_ball', count: 1 },
      { type: 'scissors', count: 1 },
      { type: 'spring', count: 1 },
    ],
    solutionParts: [
      loose('s23_push', 'steel_ball', 200, 240),
      loose('s23_blades', 'scissors', 240, 460),
      loose('s23_spring', 'spring', 500, 500, undefined, 30),
    ],
  },
  {
    id: 24,
    act: 4,
    title: 'PERFECT TIMING',
    goalDescription: 'Free the swinging bucket and get the rubber ball into the basket.',
    hint: 'Start the balloon below a red handle. Time the cut so the bucket hits the left end of the seesaw. Use the plank to stop an overshoot.',
    objectives: [
      { kind: 'released', label: 'Bucket free', targets: ['l24_load'] },
      { kind: 'filled', label: 'Basket', targets: ['l24_goal'] },
    ],
    icon: 'eye_hook',
    parts: [
      part('l24_anchor', 'eye_hook', 720, 160),
      part('l24_load', 'bucket', 480, 300),
      part('l24_blades', 'scissors', 700, 220),
      part('l24_beam', 'seesaw', 860, 580),
      part('l24_ball', 'rubber_ball', 885, 534),
      part('l24_goal', 'basket', 1040, 620, { acceptBall: 'rubber_ball' }),
    ],
    links: [
      { id: 'l24_rope', type: 'rope', fromId: 'l24_anchor', toId: 'l24_load' },
    ],
    inventory: [
      { type: 'balloon', count: 1 },
      { type: 'plank', count: 1, props: { width: 220 } },
    ],
    solutionParts: [
      loose('s24_timer', 'balloon', 660, 380),
      loose('s24_stop', 'plank', 1100, 460, { width: 220 }, 90),
    ],
  },
  {
    id: 25,
    act: 4,
    title: 'FULL CIRCLE',
    goalDescription: 'Ring the brass bell with the rubber ball.',
    hint: 'Lift a handle from below. Wire the switch to the fan. Mesh a gear, belt it to the conveyor and bounce the ball back.',
    icon: 'gear',
    parts: [
      part('l25_anchor', 'eye_hook', 220, 160),
      part('l25_load', 'bucket', 220, 340),
      part('l25_switch', 'switch', 220, 540),
      part('l25_shelf', 'plank', 220, 570, { width: 160 }),
      part('l25_fan', 'fan', 440, 220, { initiallyPowered: false }),
      part('l25_mill', 'windmill', 640, 200),
      part('l25_in', 'gear', 880, 200),
      part('l25_belt', 'conveyor', 820, 380, { width: 320 }),
      part('l25_ball', 'rubber_ball', 900, 320),
      part('l25_goal', 'bell', 340, 260, { acceptBall: 'rubber_ball' }),
    ],
    links: [
      { id: 'l25_rope', type: 'rope', fromId: 'l25_anchor', toId: 'l25_load' },
      { id: 'l25_drive', type: 'belt', fromId: 'l25_mill', toId: 'l25_in' },
    ],
    inventory: [
      { type: 'balloon', count: 1 },
      { type: 'scissors', count: 1 },
      { type: 'spring', count: 1 },
      { type: 'gear', count: 1 },
    ],
    solutionParts: [
      loose('s25_push', 'balloon', 160, 420),
      loose('s25_blades', 'scissors', 200, 240),
      loose('s25_spring', 'spring', 480, 560),
      loose('s25_out', 'gear', 960, 200),
    ],
    solutionLinks: [
      { id: 's25_drive', type: 'belt', fromId: 's25_out', toId: 'l25_belt' },
      { id: 's25_wire', type: 'wire', fromId: 'l25_switch', toId: 'l25_fan' },
    ],
  },
];

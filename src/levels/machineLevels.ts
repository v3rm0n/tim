import { LevelDefinition } from '../types/game';

const deg = (d: number) => (d * Math.PI) / 180;

export const MACHINE_LEVELS: LevelDefinition[] = [
  {
    id: 21,
    act: 4,
    title: 'CATCH THE WIND',
    subtitle: 'Wind Power',
    goalDescription: 'Harness the fan to send steel across the workshop into the basket.',
    hint: 'Place the windmill in the breeze and belt it to the conveyor. Catch the drop in the chute and bridge the gap with a ramp.',
    icon: 'windmill',
    parts: [
      { id: 'l21_fan', type: 'fan', x: 180, y: 220, angle: 0, flipped: false, locked: true },
      { id: 'l21_belt', type: 'conveyor', x: 400, y: 300, angle: 0, flipped: false, locked: true, props: { width: 240 } },
      { id: 'l21_ball', type: 'steel_ball', x: 440, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l21_goal', type: 'basket', x: 1100, y: 600, angle: 0, flipped: false, locked: true },
    ],
    links: [],
    inventory: [
      { type: 'chute', count: 1 },
      { type: 'windmill', count: 1 },
      { type: 'plank', count: 1, props: { width: 200 } },
    ],
    solutionParts: [
      { id: 's21_chute', type: 'chute', x: 660, y: 360, angle: 0, flipped: false, locked: false },
      { id: 's21_ramp', type: 'plank', x: 860, y: 460, angle: deg(15), flipped: false, locked: false, props: { width: 200 } },
      { id: 's21_mill', type: 'windmill', x: 320, y: 180, angle: 0, flipped: false, locked: false },
    ],
    solutionLinks: [
      { id: 's21_drive', type: 'belt', fromId: 's21_mill', toId: 'l21_belt' },
    ],
  },
  {
    id: 22,
    act: 4,
    title: 'MISSING TEETH',
    subtitle: 'Gear Trains',
    goalDescription: 'Reverse the conveyor and use steel to launch terracotta into the bell.',
    hint: 'Each gear contact reverses the drive. Put the seesaw beside the short wall so steel lands on its right end.',
    icon: 'gear',
    parts: [
      { id: 'l22_red', type: 'rubber_ball', x: 320, y: 460, angle: 0, flipped: false, locked: true },
      { id: 'l22_stop', type: 'plank', x: 280, y: 600, angle: deg(90), flipped: false, locked: true, props: { width: 180 } },
      { id: 'l22_driver', type: 'motor', x: 400, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l22_in', type: 'gear', x: 660, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l22_out', type: 'gear', x: 900, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l22_belt', type: 'conveyor', x: 780, y: 360, angle: 0, flipped: false, locked: true, props: { width: 280 } },
      { id: 'l22_ball', type: 'steel_ball', x: 720, y: 300, angle: 0, flipped: false, locked: true },
      { id: 'l22_goal', type: 'bell', x: 280, y: 260, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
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
      { id: 's22_mid1', type: 'gear', x: 740, y: 200, angle: 0, flipped: false, locked: false },
      { id: 's22_mid2', type: 'gear', x: 820, y: 200, angle: 0, flipped: false, locked: false },
      { id: 's22_beam', type: 'seesaw', x: 400, y: 600, angle: 0, flipped: false, locked: false },
    ],
  },
  {
    id: 23,
    act: 4,
    title: 'SNIP & SPRING',
    subtitle: 'Cutting a Tether',
    goalDescription: 'Cut the seesaw loose with the scissors and bounce terracotta over the wall.',
    hint: 'Put the blades across the rope for a green dot. Drop steel on a red handle. Aim the spring where terracotta rolls off the beam.',
    objectives: [
      { kind: 'released', label: 'Beam free', targets: ['l23_beam'] },
      { kind: 'rung', label: 'Bell', targets: ['l23_goal'] },
    ],
    icon: 'scissors',
    parts: [
      { id: 'l23_anchor', type: 'eye_hook', x: 260, y: 620, angle: 0, flipped: false, locked: true },
      { id: 'l23_beam', type: 'seesaw', x: 348, y: 340, angle: 0, flipped: false, locked: true },
      { id: 'l23_load', type: 'rubber_ball', x: 396, y: 294, angle: 0, flipped: false, locked: true },
      { id: 'l23_wall', type: 'plank', x: 680, y: 500, angle: deg(90), flipped: false, locked: true, props: { width: 240 } },
      { id: 'l23_goal', type: 'bell', x: 820, y: 340, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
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
      { id: 's23_push', type: 'steel_ball', x: 200, y: 240, angle: 0, flipped: false, locked: false },
      { id: 's23_blades', type: 'scissors', x: 240, y: 460, angle: 0, flipped: false, locked: false },
      { id: 's23_spring', type: 'spring', x: 500, y: 500, angle: deg(30), flipped: false, locked: false },
    ],
  },
  {
    id: 24,
    act: 4,
    title: 'PERFECT TIMING',
    subtitle: 'Pendulum Release',
    goalDescription: 'Cut the swinging bucket free and launch terracotta into the basket.',
    hint: 'Start the balloon below a red handle. Time the cut so the bucket hits the left end of the seesaw. Use the plank to stop an overshoot.',
    objectives: [
      { kind: 'released', label: 'Bucket free', targets: ['l24_load'] },
      { kind: 'filled', label: 'Basket', targets: ['l24_goal'] },
    ],
    icon: 'eye_hook',
    parts: [
      { id: 'l24_anchor', type: 'eye_hook', x: 720, y: 160, angle: 0, flipped: false, locked: true },
      { id: 'l24_load', type: 'bucket', x: 480, y: 300, angle: 0, flipped: false, locked: true },
      { id: 'l24_blades', type: 'scissors', x: 700, y: 220, angle: 0, flipped: false, locked: true },
      { id: 'l24_beam', type: 'seesaw', x: 860, y: 580, angle: 0, flipped: false, locked: true },
      { id: 'l24_ball', type: 'rubber_ball', x: 885, y: 534, angle: 0, flipped: false, locked: true },
      { id: 'l24_goal', type: 'basket', x: 1040, y: 620, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
    ],
    links: [
      { id: 'l24_rope', type: 'rope', fromId: 'l24_anchor', toId: 'l24_load' },
    ],
    inventory: [
      { type: 'balloon', count: 1 },
      { type: 'plank', count: 1, props: { width: 220 } },
    ],
    solutionParts: [
      { id: 's24_timer', type: 'balloon', x: 660, y: 380, angle: 0, flipped: false, locked: false },
      { id: 's24_stop', type: 'plank', x: 1100, y: 460, angle: deg(90), flipped: false, locked: false, props: { width: 220 } },
    ],
  },
  {
    id: 25,
    act: 4,
    title: 'FULL CIRCLE',
    subtitle: 'Mechanical Finale',
    goalDescription: 'Release the bucket, reverse the windmill drive and ring the bell with terracotta.',
    hint: 'Lift a handle from below. Wire the switch to the fan. Mesh a gear, belt it to the conveyor and bounce the ball back.',
    icon: 'gear',
    parts: [
      { id: 'l25_anchor', type: 'eye_hook', x: 220, y: 160, angle: 0, flipped: false, locked: true },
      { id: 'l25_load', type: 'bucket', x: 220, y: 340, angle: 0, flipped: false, locked: true },
      { id: 'l25_switch', type: 'switch', x: 220, y: 540, angle: 0, flipped: false, locked: true },
      { id: 'l25_shelf', type: 'plank', x: 220, y: 570, angle: 0, flipped: false, locked: true, props: { width: 160 } },
      { id: 'l25_fan', type: 'fan', x: 440, y: 220, angle: 0, flipped: false, locked: true, props: { initiallyPowered: false } },
      { id: 'l25_mill', type: 'windmill', x: 640, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l25_in', type: 'gear', x: 880, y: 200, angle: 0, flipped: false, locked: true },
      { id: 'l25_belt', type: 'conveyor', x: 820, y: 380, angle: 0, flipped: false, locked: true, props: { width: 320 } },
      { id: 'l25_ball', type: 'rubber_ball', x: 900, y: 320, angle: 0, flipped: false, locked: true },
      { id: 'l25_goal', type: 'bell', x: 340, y: 260, angle: 0, flipped: false, locked: true, props: { acceptBall: 'rubber_ball' } },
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
      { id: 's25_push', type: 'balloon', x: 160, y: 420, angle: 0, flipped: false, locked: false },
      { id: 's25_blades', type: 'scissors', x: 200, y: 240, angle: 0, flipped: false, locked: false },
      { id: 's25_spring', type: 'spring', x: 480, y: 560, angle: 0, flipped: false, locked: false },
      { id: 's25_out', type: 'gear', x: 960, y: 200, angle: 0, flipped: false, locked: false },
    ],
    solutionLinks: [
      { id: 's25_drive', type: 'belt', fromId: 's25_out', toId: 'l25_belt' },
      { id: 's25_wire', type: 'wire', fromId: 'l25_switch', toId: 'l25_fan' },
    ],
  },
];

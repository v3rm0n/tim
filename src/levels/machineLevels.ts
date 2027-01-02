import { LevelDefinition } from '../types/game';
import { loose, part } from './builders';

export const MACHINE_LEVELS: LevelDefinition[] = [
  {
    id: 21,
    act: 4,
    title: 'CATCH THE WIND',
    slug: 'catch-the-wind',
    autoResetAfter: 8,
    goalDescription: 'Send the steel ball from the moving conveyor through the chute and over the plank into the basket.',
    objectives: [
      { kind: 'route', label: 'Steel ball', mover: 'steel_ball', targets: ['conveyor', 'chute', 'plank'] },
      { kind: 'filled', label: 'Basket', targets: ['catch-the-wind-goal'] },
    ],
    hints: [
      'Turn the existing breeze into motion before guiding the load off the ride.',
      'Place the windmill in the breeze and belt it to the conveyor. Catch the drop in the chute and bridge the gap with a ramp.',
    ],
    icon: 'windmill',
    parts: [
      part('catch-the-wind-fan', 'fan', 180, 220),
      part('catch-the-wind-belt', 'conveyor', 420, 300, { width: 240 }),
      part('catch-the-wind-ball', 'steel_ball', 440, 200),
      part('catch-the-wind-goal', 'basket', 1100, 600),
    ],
    links: [],
    inventory: [
      { type: 'chute', count: 1 },
      { type: 'windmill', count: 1 },
      { type: 'plank', count: 1, props: { width: 200 } },
    ],
    solutionParts: [
      loose('catch-the-wind-solution-chute', 'chute', 660, 360),
      loose('catch-the-wind-solution-ramp', 'plank', 860, 460, { width: 200 }, 15),
      loose('catch-the-wind-solution-mill', 'windmill', 320, 180),
    ],
    solutionLinks: [
      { id: 'catch-the-wind-solution-drive', type: 'belt', fromId: 'catch-the-wind-solution-mill', toId: 'catch-the-wind-belt' },
    ],
  },
  {
    id: 22,
    act: 4,
    title: 'MISSING TEETH',
    slug: 'missing-teeth',
    autoResetAfter: 6,
    goalDescription: 'Ring the bell on the left with the rubber ball.',
    hints: [
      'The drive must reverse before the two loads meet.',
      'Each gear contact reverses the drive. Put the seesaw beside the short wall so the steel ball lands on its right end.',
    ],
    icon: 'gear',
    parts: [
      part('missing-teeth-red', 'rubber_ball', 320, 460),
      part('missing-teeth-stop', 'plank', 280, 600, { width: 180 }, 90),
      part('missing-teeth-driver', 'motor', 400, 200),
      part('missing-teeth-in', 'gear', 660, 200),
      part('missing-teeth-out', 'gear', 900, 200),
      part('missing-teeth-belt', 'conveyor', 780, 360, { width: 280 }),
      part('missing-teeth-ball', 'steel_ball', 720, 300),
      part('missing-teeth-goal', 'bell', 280, 260, { acceptBall: 'rubber_ball' }),
    ],
    links: [
      { id: 'missing-teeth-input-belt', type: 'belt', fromId: 'missing-teeth-driver', toId: 'missing-teeth-in' },
      { id: 'missing-teeth-output-belt', type: 'belt', fromId: 'missing-teeth-out', toId: 'missing-teeth-belt' },
    ],
    inventory: [
      { type: 'gear', count: 2 },
      { type: 'seesaw', count: 1 },
    ],
    solutionParts: [
      loose('missing-teeth-solution-mid1', 'gear', 740, 200),
      loose('missing-teeth-solution-mid2', 'gear', 820, 200),
      loose('missing-teeth-solution-beam', 'seesaw', 400, 580),
    ],
  },
  {
    id: 23,
    act: 4,
    title: 'SNIP & SPRING',
    slug: 'snip-and-spring',
    autoResetAfter: 7,
    goalDescription: 'Free the seesaw and ring the bell with the rubber ball.',
    hints: [
      'Use a falling weight to free the tether, then redirect the released load upward.',
      'Put the scissors across the rope for a green dot. Drop the steel ball on a red handle. Aim the spring where the rubber ball rolls off the seesaw.',
    ],
    objectives: [
      { kind: 'released', label: 'Seesaw free', targets: ['snip-and-spring-beam'] },
      { kind: 'rung', label: 'Bell', targets: ['snip-and-spring-goal'] },
    ],
    icon: 'scissors',
    parts: [
      part('snip-and-spring-anchor', 'eye_hook', 260, 620),
      part('snip-and-spring-beam', 'seesaw', 348, 340),
      part('snip-and-spring-load', 'rubber_ball', 396, 294),
      part('snip-and-spring-wall', 'plank', 680, 540, { width: 240 }, 90),
      part('snip-and-spring-goal', 'bell', 820, 340, { acceptBall: 'rubber_ball' }),
    ],
    links: [
      { id: 'snip-and-spring-rope', type: 'rope', fromId: 'snip-and-spring-anchor', toId: 'snip-and-spring-beam', toSide: -1 },
    ],
    inventory: [
      { type: 'steel_ball', count: 1 },
      { type: 'scissors', count: 1 },
      { type: 'spring', count: 1 },
    ],
    solutionParts: [
      loose('snip-and-spring-solution-push', 'steel_ball', 200, 240),
      loose('snip-and-spring-solution-blades', 'scissors', 240, 460),
      loose('snip-and-spring-solution-spring', 'spring', 500, 500, undefined, 30),
    ],
  },
  {
    id: 24,
    act: 4,
    title: 'PERFECT TIMING',
    slug: 'perfect-timing',
    autoResetAfter: 6,
    goalDescription: 'Free the swinging bucket and bank the rubber ball off a plank into the basket.',
    hints: [
      'The swinging bucket has to be released at the right moment.',
      'Place the scissors across the rope near the eye hook and start the balloon below a red handle so the bucket hits the left end of the seesaw. Use the plank to stop an overshoot.',
    ],
    objectives: [
      { kind: 'released', label: 'Bucket free', targets: ['perfect-timing-load'] },
      { kind: 'route', label: 'Bank shot', mover: 'rubber_ball', targets: ['plank'] },
      { kind: 'filled', label: 'Basket', targets: ['perfect-timing-goal'] },
    ],
    icon: 'eye_hook',
    parts: [
      part('perfect-timing-anchor', 'eye_hook', 720, 160),
      part('perfect-timing-load', 'bucket', 480, 300),
      part('perfect-timing-beam', 'seesaw', 860, 580),
      part('perfect-timing-ball', 'rubber_ball', 890, 534),
      part('perfect-timing-goal', 'basket', 1050, 620, { acceptBall: 'rubber_ball' }),
    ],
    links: [
      { id: 'perfect-timing-rope', type: 'rope', fromId: 'perfect-timing-anchor', toId: 'perfect-timing-load' },
    ],
    inventory: [
      { type: 'balloon', count: 1 },
      { type: 'plank', count: 1, props: { width: 220 } },
      { type: 'scissors', count: 1 },
    ],
    solutionParts: [
      loose('perfect-timing-solution-timer', 'balloon', 660, 380),
      loose('perfect-timing-solution-stop', 'plank', 1120, 480, { width: 220 }, 105),
      loose('perfect-timing-solution-blades', 'scissors', 700, 220),
    ],
  },
  {
    id: 25,
    act: 4,
    title: 'FULL CIRCLE',
    slug: 'full-circle',
    autoResetAfter: 9,
    goalDescription: 'Free the bucket, press the trip switch and ring the bell with the rubber ball.',
    objectives: [
      { kind: 'released', label: 'Bucket free', targets: ['full-circle-load'] },
      { kind: 'triggered', label: 'Trip switch', targets: ['full-circle-switch'] },
      { kind: 'rung', label: 'Bell', targets: ['full-circle-goal'] },
    ],
    hints: [
      'Free the suspended weight to start a return trip.',
      'Lift a handle from below. Wire the trip switch to the fan. Mesh a gear, belt it to the conveyor and bounce the rubber ball back.',
    ],
    icon: 'gear',
    signalPorts: { fixed: ['full-circle-switch', 'full-circle-fan'] },
    parts: [
      part('full-circle-anchor', 'eye_hook', 230, 160),
      part('full-circle-load', 'bucket', 220, 340),
      part('full-circle-switch', 'switch', 220, 500),
      part('full-circle-shelf', 'plank', 220, 570, { width: 160 }),
      part('full-circle-fan', 'fan', 440, 220, { initiallyPowered: false }),
      part('full-circle-mill', 'windmill', 640, 200),
      part('full-circle-in', 'gear', 880, 200),
      part('full-circle-belt', 'conveyor', 820, 380, { width: 320 }),
      part('full-circle-ball', 'rubber_ball', 900, 320),
      part('full-circle-goal', 'bell', 340, 260, { acceptBall: 'rubber_ball' }),
    ],
    links: [
      { id: 'full-circle-rope', type: 'rope', fromId: 'full-circle-anchor', toId: 'full-circle-load' },
      { id: 'full-circle-drive', type: 'belt', fromId: 'full-circle-mill', toId: 'full-circle-in' },
    ],
    inventory: [
      { type: 'balloon', count: 1 },
      { type: 'scissors', count: 1 },
      { type: 'spring', count: 1 },
      { type: 'gear', count: 1 },
    ],
    solutionParts: [
      loose('full-circle-solution-push', 'balloon', 160, 420),
      loose('full-circle-solution-blades', 'scissors', 200, 240),
      loose('full-circle-solution-spring', 'spring', 480, 560),
      loose('full-circle-solution-out', 'gear', 960, 200),
    ],
    solutionLinks: [
      { id: 'full-circle-solution-drive', type: 'belt', fromId: 'full-circle-solution-out', toId: 'full-circle-belt' },
      { id: 'full-circle-solution-wire', type: 'wire', fromId: 'full-circle-switch', toId: 'full-circle-fan' },
    ],
  },
];

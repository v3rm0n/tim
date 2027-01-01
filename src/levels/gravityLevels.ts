import { LevelDefinition } from '../types/game';
import { loose, part } from './builders';

export const GRAVITY_LEVELS: LevelDefinition[] = [
  {
    id: 31, act: 6, title: 'LIGHT TOUCH', slug: 'light-touch', icon: 'seesaw',
    autoResetAfter: 11,
    goalDescription: 'Get the rubber ball into the basket beyond the barrier.',
    hints: [
      'Make lift on one side turn into forward motion on the other.',
      'Tie a balloon to the left end of the seesaw. Guide the rolling rubber ball down a plank onto a spring to clear the wall.',
    ],
    parts: [
      part('beam', 'seesaw', 380, 300),
      part('red', 'rubber_ball', 380, 254),
      part('wall', 'plank', 940, 580, { width: 180 }, 90),
      part('catch', 'basket', 1040, 500, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    inventory: [
      { type: 'balloon', count: 1 },
      { type: 'plank', count: 1, props: { width: 220 } },
      { type: 'spring', count: 1 },
    ],
    solutionParts: [
      loose('lift', 'balloon', 280, 160),
      loose('ramp', 'plank', 560, 400, { width: 220 }, 15),
      loose('bounce', 'spring', 800, 560, undefined, 15),
    ],
    solutionLinks: [{ id: 'liftCord', type: 'rope', fromId: 'lift', toId: 'beam', toSide: -1 }],
  },
  {
    id: 32, act: 6, title: 'WAKE-UP CALL', slug: 'wake-up-call', icon: 'eye_hook',
    autoResetAfter: 10,
    goalDescription: 'Ring the high bell with the rubber ball.',
    hints: [
      'The hanging weight needs a running start to wake the drive.',
      'Swing the bucket from an eye hook into the gerbil wheel, belt it to the conveyor, and angle a spring to rebound the rubber ball up to the bell.',
    ],
    parts: [
      part('weight', 'bucket', 140, 280),
      part('conveyor', 'conveyor', 720, 220, { width: 260 }),
      part('red', 'rubber_ball', 640, 160),
      part('goal', 'bell', 980, 160, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    inventory: [
      { type: 'eye_hook', count: 1 },
      { type: 'gerbil', count: 1 },
      { type: 'spring', count: 1 },
    ],
    solutionParts: [
      loose('hook', 'eye_hook', 420, 120),
      loose('runner', 'gerbil', 600, 360),
      loose('bounce', 'spring', 1080, 560, undefined, -15),
    ],
    solutionLinks: [
      { id: 'swing', type: 'rope', fromId: 'hook', toId: 'weight' },
      { id: 'drive', type: 'belt', fromId: 'runner', toId: 'conveyor' },
    ],
  },
  {
    id: 33, act: 6, title: 'FREIGHT LIFT', slug: 'freight-lift', icon: 'pulley',
    autoResetAfter: 9,
    goalDescription: 'Load the counterweight hoist and raise the rubber ball to ring the high bell.',
    hints: [
      'Put the heavier load to work lifting the lighter one.',
      'Build a two-stage ramp to roll the steel ball into the left bucket, then route a hoist rope over pulleys above both buckets.',
    ],
    parts: [
      part('pail', 'bucket', 220, 340),
      part('steel', 'steel_ball', 500, 100),
      part('cargo', 'bucket', 1020, 560),
      part('red', 'rubber_ball', 1020, 460),
      part('tower', 'plank', 640, 380, { width: 500 }, 90),
      part('goal', 'bell', 1020, 180, { acceptBall: 'rubber_ball' }),
    ],
    links: [],
    inventory: [
      { type: 'pulley', count: 2 },
      { type: 'plank', count: 2, props: { width: 160 } },
    ],
    solutionParts: [
      loose('near', 'pulley', 240, 100),
      loose('far', 'pulley', 1000, 100),
      loose('upper', 'plank', 480, 180, { width: 160 }, -15),
      loose('lower', 'plank', 340, 260, { width: 160 }, -15),
    ],
    solutionLinks: [{ id: 'hoist', type: 'rope', fromId: 'pail', toId: 'cargo', viaIds: ['near', 'far'] }],
  },
  {
    id: 34, act: 6, title: 'POINT TAKEN', slug: 'point-taken', icon: 'scissors',
    autoResetAfter: 13,
    goalDescription: 'Cut the balloon tether and deliver the steel ball into the marked basket.',
    hints: [
      'Free the tether in two stages to open the route for the falling load.',
      'Sever the lower tether so the balloon pops on the upper scissors and opens the trapdoor. Not every piece in the tray is needed.',
    ],
    objectives: [
      { kind: 'released', label: 'Tether cut', targets: ['float'] },
      { kind: 'filled', label: 'Steel ball', targets: ['catch'] },
    ],
    parts: [
      part('hook', 'eye_hook', 340, 580),
      part('float', 'balloon', 340, 300),
      part('tips', 'scissors', 292, 100),
      part('weight', 'steel_ball', 720, 160),
      part('gate', 'trapdoor', 720, 220),
      part('wall', 'plank', 980, 560, { width: 140 }, 90),
      part('catch', 'basket', 1100, 580, { acceptBall: 'steel_ball' }),
    ],
    links: [{ id: 'stay', type: 'rope', fromId: 'hook', toId: 'float' }],
    inventory: [
      { type: 'scissors', count: 1 },
      { type: 'rubber_ball', count: 1 },
      { type: 'plank', count: 1, props: { width: 180 } },
      { type: 'spring', count: 1 },
      { type: 'eye_hook', count: 1 },
    ],
    solutionParts: [
      loose('cut', 'scissors', 320, 460),
      loose('push', 'rubber_ball', 280, 340),
      loose('ramp', 'plank', 740, 380, { width: 180 }, 15),
      loose('bounce', 'spring', 900, 580, undefined, 15),
    ],
    solutionLinks: [{ id: 'signal', type: 'wire', fromId: 'float', toId: 'gate' }],
  },
  {
    id: 35, act: 6, title: 'UNDER TENSION', slug: 'under-tension', icon: 'bucket',
    autoResetAfter: 12,
    goalDescription: 'Catch the steel ball in the corner basket.',
    hints: [
      'Raise one side while freeing the other, then clear the upper obstacle.',
      'Hoist the left end of the seesaw over two pulleys while cutting the right tether. Wake the gerbil wheel to spin the high gear and pop the release balloon.',
    ],
    parts: [
      part('pail', 'bucket', 120, 400),
      part('near', 'pulley', 144, 140),
      part('beam', 'seesaw', 460, 360),
      part('red', 'rubber_ball', 460, 314),
      part('hook', 'eye_hook', 548, 160),
      part('gear', 'gear', 860, 140),
      part('float', 'balloon', 860, 400),
      part('weight', 'steel_ball', 1000, 160),
      part('gate', 'trapdoor', 1000, 220),
      part('catch', 'basket', 1180, 600, { acceptBall: 'steel_ball' }),
    ],
    links: [
      { id: 'stay', type: 'rope', fromId: 'hook', toId: 'beam', toSide: 1 },
      { id: 'signal', type: 'wire', fromId: 'float', toId: 'gate' },
    ],
    inventory: [
      { type: 'pulley', count: 1 },
      { type: 'scissors', count: 1 },
      { type: 'balloon', count: 1 },
      { type: 'gerbil', count: 1 },
      { type: 'plank', count: 1, props: { width: 160 } },
      { type: 'gear', count: 1 },
    ],
    solutionParts: [
      loose('far', 'pulley', 340, 140),
      loose('cut', 'scissors', 540, 220),
      loose('push', 'balloon', 500, 280),
      loose('runner', 'gerbil', 680, 520),
      loose('ramp', 'plank', 1020, 420, { width: 160 }, 15),
    ],
    solutionLinks: [
      { id: 'lift', type: 'rope', fromId: 'pail', toId: 'beam', toSide: -1, viaIds: ['near', 'far'] },
      { id: 'drive', type: 'belt', fromId: 'runner', toId: 'gear' },
    ],
  },
];

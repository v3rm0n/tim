import { PartInstance, PartLink, PartType } from '../types/game';

interface SandboxExample {
  name: string;
  icon: PartType;
  tip: string;
  parts: PartInstance[];
  links: PartLink[];
}

function piece(id: string, type: PartType, x: number, y: number, degrees = 0, width?: number): PartInstance {
  return { id, type, x, y, angle: degrees * Math.PI / 180, locked: false, flipped: false, props: width ? { width } : undefined };
}

export const SANDBOX_EXAMPLES: SandboxExample[] = [
  {
    name: 'Wind power',
    icon: 'windmill',
    tip: 'Run the machine, then try moving the fan or flipping the windmill.',
    parts: [
      piece('fan', 'fan', 160, 240),
      piece('mill', 'windmill', 380, 220),
      piece('belt', 'conveyor', 500, 420, 0, 280),
      piece('ball', 'steel_ball', 460, 300),
      piece('goal', 'basket', 800, 580),
    ],
    links: [{ id: 'drive', type: 'belt', fromId: 'mill', toId: 'belt' }],
  },
  {
    name: 'Reverse gears',
    icon: 'gear',
    tip: 'The second gear turns the other way. Try sliding it away from the first.',
    parts: [
      piece('motor', 'motor', 300, 240),
      piece('input', 'gear', 520, 240),
      piece('output', 'gear', 600, 240),
      piece('belt', 'conveyor', 680, 420, 0, 280),
      piece('ball', 'steel_ball', 620, 340),
      piece('goal', 'basket', 380, 580),
    ],
    links: [
      { id: 'drive', type: 'belt', fromId: 'motor', toId: 'input' },
      { id: 'return', type: 'belt', fromId: 'output', toId: 'belt' },
    ],
  },
  {
    name: 'Cut the cord',
    icon: 'scissors',
    tip: 'Steel closes the scissors and the bucket drops onto the switch. Try pushing the handles from below with a balloon.',
    parts: [
      piece('weight', 'steel_ball', 640, 140),
      piece('anchor', 'eye_hook', 700, 180),
      piece('pail', 'bucket', 700, 400),
      piece('cut', 'scissors', 680, 280),
      piece('button', 'switch', 700, 580),
      piece('gate', 'trapdoor', 920, 360),
      piece('ball', 'rubber_ball', 920, 330),
      piece('goal', 'basket', 920, 600),
    ],
    links: [
      { id: 'line', type: 'rope', fromId: 'anchor', toId: 'pail' },
      { id: 'signal', type: 'wire', fromId: 'button', toId: 'gate' },
    ],
  },
  {
    name: 'Wake up',
    icon: 'gerbil',
    tip: 'The falling ball wakes the gerbil. Move it away from the wheel and try again.',
    parts: [
      piece('starter', 'rubber_ball', 300, 120),
      piece('runner', 'gerbil', 320, 340),
      piece('belt', 'conveyor', 700, 420, 0, 280),
      piece('ball', 'steel_ball', 640, 320),
      piece('goal', 'basket', 1000, 580),
    ],
    links: [{ id: 'drive', type: 'belt', fromId: 'runner', toId: 'belt' }],
  },
  {
    name: 'Air lift',
    icon: 'balloon',
    tip: 'The balloon tips the seesaw so rubber rolls toward the bell. Try tying the balloon to the other end.',
    parts: [
      piece('lift', 'balloon', 640, 240),
      piece('beam', 'seesaw', 728, 500),
      piece('load', 'rubber_ball', 728, 454),
      { ...piece('bell', 'bell', 900, 580), props: { acceptBall: 'rubber_ball' } },
    ],
    links: [{ id: 'liftCord', type: 'rope', fromId: 'lift', toId: 'beam', toSide: -1 }],
  },
  {
    name: 'Knock-on',
    icon: 'boxing_glove',
    tip: 'Follow the punch, puff and bounce. Try tilting the trampoline one notch.',
    parts: [
      piece('start', 'steel_ball', 200, 180),
      piece('fist', 'boxing_glove', 260, 340),
      piece('pump', 'bellows', 440, 360),
      piece('red', 'rubber_ball', 560, 360),
      piece('shelf', 'plank', 600, 390, 0, 180),
      piece('mat', 'trampoline', 920, 500, -45),
      { ...piece('target', 'bell', 480, 240), props: { acceptBall: 'rubber_ball' } },
    ],
    links: [],
  },
  {
    name: 'Slow burn',
    icon: 'candle',
    tip: 'The gold lead supplies power. The fuse starts the laser. Try changing its length or flipping it.',
    parts: [
      piece('motor', 'motor', 220, 260),
      piece('gen', 'generator', 440, 260),
      piece('wax', 'candle', 280, 480),
      piece('stand', 'plank', 280, 519, 0, 80),
      piece('delay', 'fuse', 380, 440, 0, 160),
      piece('laser', 'laser', 620, 360),
      piece('sensor', 'sensor', 900, 360),
      piece('bell', 'bell', 900, 540),
    ],
    links: [
      { id: 'drive', type: 'belt', fromId: 'motor', toId: 'gen' },
      { id: 'supply', type: 'power', fromId: 'gen', toId: 'laser' },
      { id: 'signal', type: 'wire', fromId: 'delay', toId: 'laser' },
      { id: 'goal', type: 'wire', fromId: 'sensor', toId: 'bell' },
    ],
  },
  {
    name: 'Sky show',
    icon: 'rocket',
    tip: 'Steel clicks the flashlight on. Keep the rocket on its shelf and slide the lens to focus on the tail.',
    parts: [
      piece('steel', 'steel_ball', 180, 220),
      piece('lamp', 'flashlight', 200, 500),
      piece('bench', 'plank', 200, 531, 0, 140),
      piece('glass', 'magnifier', 460, 500),
      piece('rocket', 'rocket', 600, 460),
      piece('pad', 'plank', 600, 513, 0, 80),
      piece('wall', 'brick_wall', 600, 300),
      piece('bell', 'bell', 600, 140),
    ],
    links: [],
  },
  {
    name: 'Cat nap',
    icon: 'cat',
    tip: 'The mouse runs from the cat. Move the bowl along the shelf, then try letting it fall off the end.',
    parts: [
      piece('bowl', 'fishbowl', 120, 340),
      piece('cat', 'cat', 240, 342),
      piece('mouse', 'mouse', 380, 354),
      piece('start', 'plank', 260, 380, 0, 360),
      piece('step', 'plank', 640, 440, 0, 220),
      piece('ledge', 'plank', 900, 524, 0, 160),
      piece('home', 'mouse_hole', 920, 480),
    ],
    links: [],
  },
  {
    name: 'Night light',
    icon: 'bulb',
    tip: 'The pail pulls the bulb on. The solar panel powers a motor that winds the box. Flip the motor to launch left.',
    parts: [
      piece('load', 'steel_ball', 156, 240),
      piece('guide', 'pulley', 180, 130),
      piece('pail', 'bucket', 156, 460),
      piece('bulb', 'bulb', 360, 220),
      piece('panel', 'solar_panel', 500, 220),
      { ...piece('motor', 'motor', 300, 560), props: { requiresPower: true } },
      piece('box', 'jack_box', 520, 560),
      piece('steel', 'steel_ball', 520, 430),
      { ...piece('target', 'bell', 920, 380), props: { acceptBall: 'steel_ball' } },
    ],
    links: [
      { id: 'pull', type: 'rope', fromId: 'pail', toId: 'bulb', viaIds: ['guide'] },
      { id: 'supply', type: 'power', fromId: 'panel', toId: 'motor' },
      { id: 'wind', type: 'belt', fromId: 'motor', toId: 'box' },
    ],
  },
  {
    // The two paths on the hero board meet at the conveyor. The switch
    // starts the motor just as the ball bounces back from the spring.
    name: 'Chain reaction',
    icon: 'steel_ball',
    tip: 'Watch the rubber ball bounce back onto the belt. The bucket pulls the gate open.',
    parts: [
      { ...piece('ramp', 'plank', 302, 117, 15, 360), locked: true },
      piece('starter', 'steel_ball', 340, 88),
      { ...piece('shelf', 'plank', 560, 170, 0, 180), locked: true },
      ...[510, 550, 590, 630].map(x => piece(`domino-${x}`, 'domino', x, 128)),
      { ...piece('switch', 'switch', 695, 195), locked: true },
      { ...piece('motor', 'motor', 545, 400), locked: true },
      piece('belt', 'conveyor', 740, 330, 0, 240),
      { ...piece('fan', 'fan', 920, 185), locked: true, flipped: true },
      piece('balloon', 'balloon', 800, 170),
      piece('pin', 'pin', 730, 150),
      piece('release', 'trapdoor', 800, 270),
      piece('cargo', 'rubber_ball', 800, 238),
      { ...piece('laser', 'laser', 610, 576, -30), locked: true },
      piece('high', 'mirror', 785, 476, 30),
      piece('low', 'mirror', 785, 576, 45),
      piece('sensor', 'sensor', 915, 576),
      piece('left', 'pulley', 1010, 56),
      piece('right', 'pulley', 1190, 56),
      piece('bucket', 'bucket', 986, 405),
      piece('gate', 'trapdoor', 1190, 265),
      piece('final', 'steel_ball', 1190, 226),
      piece('goal', 'basket', 1190, 580),
      { ...piece('spring', 'spring', 420, 450, 45), locked: true },
    ],
    links: [
      { id: 'start', type: 'wire', fromId: 'switch', toId: 'motor' },
      { id: 'drive', type: 'belt', fromId: 'motor', toId: 'belt' },
      { id: 'breeze', type: 'wire', fromId: 'sensor', toId: 'fan' },
      { id: 'drop', type: 'wire', fromId: 'balloon', toId: 'release' },
      { id: 'hoist', type: 'rope', fromId: 'bucket', toId: 'gate', viaIds: ['left', 'right'] },
    ],
  },
];

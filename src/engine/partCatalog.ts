import { PartCategory, PartInstance, PartSpec, PartType, TrayType } from '../types/game';
import { isStrikeOnlyBell } from '../parts/bell';
import { registeredParts, registeredSpecs, type RegisteredPartType } from '../parts/registry';

export const PUNCH_REACH = 96;
export { isStrikeOnlyBell };

export const PART_CATALOG: Record<PartType, PartSpec> = {
  ...registeredSpecs,
  mouse: {
    type: 'mouse', name: 'Mouse',
    width: 52, height: 34, shape: 'box', rotatable: false, flippable: true, snapDegrees: 15,
    description: 'A visible cat within 260 units on the same level starts a run. The mouse clears short gaps and dives into the first empty hole.',
  },
  cat: {
    type: 'cat', name: 'Cat',
    width: 76, height: 58, shape: 'box', rotatable: false, flippable: true, snapDegrees: 15,
    description: 'Chases mice in sight on the same level. A nearby fishbowl takes priority. Walking paws can press a switch.',
  },
  fishbowl: {
    type: 'fishbowl', name: 'Fishbowl',
    width: 70, height: 64, shape: 'box', rotatable: false, flippable: false, snapDegrees: 15,
    description: 'Set the bowl on a shelf. A cat within 360 units on the same level will follow it and settle beside the glass.',
  },
  mouse_hole: {
    type: 'mouse_hole', name: 'Mouse Hole',
    width: 68, height: 66, shape: 'box', rotatable: false, flippable: false, snapDegrees: 15, wireSource: true,
    description: 'Shelters one mouse.',
    signalTip: 'The wire signal turns on when the mouse enters and stays on until Reset.',
  },
  jack_box: {
    type: 'jack_box', name: 'Jack-in-the-Box',
    width: 96, height: 76, shape: 'box', rotatable: false, flippable: false, snapDegrees: 15, beltTarget: true,
    description: 'Belt a turning shaft to the brass hub. Each full turn launches the load up and to the side. Reverse the drive to aim left.',
  },
  bulb: {
    type: 'bulb', name: 'Pull-cord Bulb',
    width: 88, height: 60, shape: 'box', rotatable: false, flippable: true, snapDegrees: 15, ropeNode: true,
    description: 'Tie a bucket to the pull pin over a pulley. A load in the bucket clicks on a warm beam. Flip to shine left.',
  },
  solar_panel: {
    type: 'solar_panel', name: 'Solar Panel',
    width: 76, height: 64, shape: 'box', rotatable: false, flippable: false, snapDegrees: 15,
    description: 'Aim a beam at the cells and connect a gold power lead. The supply stops when the light is blocked.',
  },
  flashlight: {
    type: 'flashlight', name: 'Flashlight',
    width: 96, height: 44, shape: 'box', rotatable: true, flippable: true, snapDegrees: 15, wireTarget: true,
    description: 'Rest it on a shelf and drop a ball on the gold button. A magnifying glass focuses the light into heat.',
    signalTip: 'A wire signal can also turn it on.',
  },
  magnifier: {
    type: 'magnifier', name: 'Magnifying Glass',
    width: 60, height: 60, shape: 'circle', radius: 30, rotatable: false, flippable: false, snapDegrees: 15,
    description: 'Slide the glass along a beam. Line up the bright focus with a wick, a red fuse tip or a rocket tail.',
  },
  rocket: {
    type: 'rocket', name: 'Rocket',
    width: 40, height: 88, shape: 'box', rotatable: true, flippable: false, snapDegrees: 15,
    description: 'Support it until a spark or focused light reaches the red tail. It flies where the nose points at ignition and breaks bricks.',
  },
  brick_wall: {
    type: 'brick_wall', name: 'Brick Wall',
    width: 120, height: 40, shape: 'box', rotatable: true, flippable: false, snapDegrees: 15,
    description: 'Supports a load and blocks light until a rocket breaks it. Stack several sections to build a larger wall.',
  },
  rubber_ball: {
    type: 'rubber_ball',
    name: 'Rubber Ball',
    width: 40,
    height: 40,
    shape: 'circle',
    radius: 20,
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    description: 'Light, bouncy terracotta rubber ball. Easily pushed by fans.',
  },
  steel_ball: {
    type: 'steel_ball',
    name: 'Steel Ball',
    width: 56,
    height: 56,
    shape: 'circle',
    radius: 28,
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    description: 'Heavy brushed-steel bowling ball. Magnetic and smashes dominoes.',
  },
  domino: {
    type: 'domino',
    name: 'Domino',
    width: 18,
    height: 64,
    shape: 'box',
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    description: 'Ivory wooden tile for classic toppling chain reactions.',
  },
  balloon: {
    type: 'balloon',
    name: 'Balloon',
    width: 48,
    height: 56,
    shape: 'circle',
    radius: 24,
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    wireSource: true,
    ropeNode: true,
    description: 'Tie a rope to lift a seesaw end. Flames, pins, scissors and spinning gears can pop the balloon.',
    signalTip: 'Its wire stays on after a pop until Reset.',
  },
  pin: {
    type: 'pin',
    name: 'Pin',
    width: 28,
    height: 28,
    shape: 'circle',
    radius: 14,
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    wireSource: true,
    description: 'Pops balloons on contact.',
    signalTip: 'After the pin pops a balloon, its wire signal stays on until Reset.',
  },
  chute: {
    type: 'chute',
    name: 'Chute',
    width: 160,
    height: 160,
    shape: 'box',
    rotatable: true,
    flippable: true,
    snapDegrees: 90,
    description: 'Turns a falling ball through 90°. A higher drop sends it farther from the lip.',
  },
  seesaw: {
    type: 'seesaw',
    name: 'Seesaw',
    width: 200,
    height: 54,
    shape: 'box',
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    ropeNode: true,
    description: 'Tie a rope to either end. A balloon pulls up, a bucket weighs down. Each end takes one rope.',
  },
  spring: {
    type: 'spring',
    name: 'Spring',
    width: 72,
    height: 62,
    shape: 'box',
    rotatable: true,
    flippable: false,
    snapDegrees: 15,
    description: 'Coiled brass launcher that rebounds balls high along its angle.',
  },
  trampoline: {
    type: 'trampoline', name: 'Trampoline',
    width: 140, height: 46, shape: 'box', rotatable: true, flippable: false, snapDegrees: 15,
    description: 'Balls gain height with each landing on the fabric. Keep it level for repeat bounces or tilt to redirect a jump.',
  },
  bellows: {
    type: 'bellows', name: 'Bellows',
    width: 128, height: 68, shape: 'box', rotatable: true, flippable: true, snapDegrees: 15,
    description: 'Bump the gold handle for a short puff. Aim the nozzle at a balloon, rubber ball or windmill. Release to reset.',
  },
  boxing_glove: {
    type: 'boxing_glove', name: 'Boxing Glove',
    width: 128, height: 60, shape: 'box', rotatable: true, flippable: true, snapDegrees: 15,
    description: 'Hit the gold button at the back to throw a punch. The dotted outline shows its reach.',
  },
  generator: {
    type: 'generator', name: 'Generator',
    width: 80, height: 80, shape: 'circle', radius: 40,
    rotatable: false, flippable: false, snapDegrees: 15, beltTarget: true,
    description: 'Belt a spinning shaft to the hub. Connect a gold plug to the outlet to supply power.',
  },
  candle: {
    type: 'candle', name: 'Candle',
    width: 40, height: 60, shape: 'box',
    rotatable: false, flippable: false, snapDegrees: 15, wireTarget: true,
    description: 'Stand it on a shelf to keep the flame in place. It lights fuses and rockets, burns ropes and pops balloons. Wind blows it out.',
  },
  fuse: {
    type: 'fuse', name: 'Fuse',
    width: 120, height: 18, shape: 'box',
    rotatable: true, flippable: true, snapDegrees: 15, wireSource: true,
    description: 'Put the red tip by a flame. Length sets the delay. The fuse can cut a rope or light another fuse.',
    signalTip: 'Once it burns through, its wire stays on until Reset.',
  },
  motor: {
    type: 'motor',
    name: 'Motor',
    width: 76,
    height: 76,
    shape: 'circle',
    radius: 36,
    rotatable: false,
    flippable: true,
    snapDegrees: 15,
    beltSource: true,
    wireTarget: true,
    description: 'Constant-torque motor. Belt to a gear, generator, box or conveyor. Flip to reverse.',
  },
  gerbil: {
    type: 'gerbil', name: 'Gerbil Wheel',
    width: 120, height: 120, shape: 'circle', radius: 60,
    rotatable: false, flippable: true, snapDegrees: 15, beltSource: true,
    description: 'A firm hit from a ball, domino, bucket or boxing glove wakes the runner. Belt to a gear, generator, box or conveyor. Flip to reverse.',
  },
  windmill: {
    type: 'windmill', name: 'Windmill',
    width: 100, height: 100, shape: 'circle', radius: 50,
    rotatable: false, flippable: true, snapDegrees: 15, beltSource: true,
    description: 'Drive the blades with a fan or a brief puff from bellows. Belt the hub to a gear, generator or conveyor. Flip to reverse.',
  },
  gear: {
    type: 'gear', name: 'Gear',
    width: 80, height: 80, shape: 'circle', radius: 40,
    rotatable: false, flippable: false, snapDegrees: 15, beltSource: true, beltTarget: true,
    description: 'Belt a motor, gerbil wheel or windmill to a gear. Touching gears reverse direction. Belt the last gear to a box or conveyor.',
  },
  scissors: {
    type: 'scissors', name: 'Scissors',
    width: 94, height: 56, shape: 'box',
    rotatable: true, flippable: false, snapDegrees: 15,
    description: 'Push a red handle with a ball, balloon or glove to cut at the green dot. The sharp tips pop balloons.',
  },
  conveyor: {
    type: 'conveyor',
    name: 'Conveyor',
    width: 184,
    height: 36,
    shape: 'box',
    rotatable: true,
    flippable: true,
    snapDegrees: 15,
    beltTarget: true,
    wireTarget: true,
    description: 'Adjust Length to extend both ends. Connect a motor, gerbil wheel, windmill or gear to drive the belt.',
  },
  eye_hook: {
    type: 'eye_hook', name: 'Eye Hook',
    width: 36, height: 36, shape: 'circle', radius: 18,
    rotatable: false, flippable: false, snapDegrees: 15, ropeNode: true,
    description: 'A fixed brass anchor. Choose Rope, tap any pulleys along the way, then tap a bucket, balloon or seesaw end.',
  },
  pulley: {
    type: 'pulley',
    name: 'Pulley',
    width: 48,
    height: 48,
    shape: 'circle',
    radius: 24,
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    ropeNode: true,
    description: 'Tap this wheel while tying a rope to redirect the pull. Use an eye hook to hang a load.',
  },
  bucket: {
    type: 'bucket',
    name: 'Bucket',
    width: 84,
    height: 66,
    shape: 'box',
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    ropeNode: true,
    description: 'Falls unless supported. Route a rope over a pulley to a gate, bulb or bell, then catch a ball to pull the line.',
  },
  fan: {
    type: 'fan',
    name: 'Fan',
    width: 68,
    height: 78,
    shape: 'box',
    rotatable: true,
    flippable: true,
    snapDegrees: 15,
    wireTarget: true,
    description: 'Blows a steady airflow cone pushing rubber balls and balloons.',
  },
  magnet: {
    type: 'magnet',
    name: 'Magnet',
    width: 64,
    height: 68,
    shape: 'box',
    rotatable: true,
    flippable: true,
    snapDegrees: 15,
    wireTarget: true,
    description: 'Attracts steel balls cleanly while ignoring rubber and wood.',
  },
  switch: {
    type: 'switch',
    name: 'Trip Switch',
    width: 66,
    height: 36,
    shape: 'box',
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    wireSource: true,
    description: 'Press with a ball or domino to turn on the wire signal. The signal stays on until Reset, even after the weight moves away.',
  },
  trapdoor: {
    type: 'trapdoor',
    name: 'Trapdoor',
    width: 100,
    height: 20,
    shape: 'box',
    rotatable: false,
    flippable: true,
    snapDegrees: 15,
    wireTarget: true,
    ropeNode: true,
    description: 'A bucket can pull the trapdoor open with a rope over a pulley.',
    signalTip: 'A wire signal can also open it.',
  },
  laser: {
    type: 'laser',
    name: 'Laser',
    width: 72,
    height: 36,
    shape: 'box',
    rotatable: true,
    flippable: true,
    snapDegrees: 15,
    wireTarget: true,
    description: 'Projects a straight crimson beam that bounces off mirrors.',
  },
  sensor: {
    type: 'sensor',
    name: 'Light Sensor',
    width: 48,
    height: 48,
    shape: 'circle',
    radius: 22,
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    wireSource: true,
    description: 'Lights up amber under a beam.',
    signalTip: 'Its wire signal stays on only while the sensor is lit.',
  },
  basket: {
    type: 'basket',
    name: 'Basket',
    width: 104,
    height: 76,
    shape: 'box',
    rotatable: false,
    flippable: false,
    snapDegrees: 15,
    description: 'Woven brass goal basket. Catch a ball inside to complete the puzzle.',
  },
};

interface TrayCategory {
  id: PartCategory;
  label: string;
  parts: TrayType[];
}

const trayCategories: TrayCategory[] = [
  {
    id: 'movers',
    label: 'Movers',
    parts: ['rubber_ball', 'steel_ball', 'domino', 'balloon', 'rocket', 'mouse', 'cat', 'fishbowl'],
  },
  {
    id: 'structure',
    label: 'Structure',
    parts: ['chute', 'seesaw', 'brick_wall', 'spring', 'trampoline'],
  },
  {
    id: 'drive',
    label: 'Drive',
    parts: ['belt', 'wire', 'power', 'motor', 'generator', 'gerbil', 'windmill', 'gear', 'conveyor', 'jack_box'],
  },
  {
    id: 'ropes',
    label: 'Ropes',
    parts: ['rope', 'eye_hook', 'pulley', 'bucket', 'scissors'],
  },
  {
    id: 'light',
    label: 'Light & fire',
    parts: ['laser', 'flashlight', 'bulb', 'magnifier', 'sensor', 'solar_panel', 'candle', 'fuse'],
  },
  {
    id: 'forces',
    label: 'Forces',
    parts: ['fan', 'bellows', 'boxing_glove', 'magnet', 'switch', 'trapdoor', 'pin'],
  },
  {
    id: 'goals',
    label: 'Goals',
    parts: ['basket', 'mouse_hole'],
  },
];

export const PART_CATEGORIES = trayCategories.map(category => {
  const parts = [...category.parts];
  for (const [type, module] of Object.entries(registeredParts)) {
    if (module.category === category.id) parts.splice(module.trayIndex ?? parts.length, 0, type as RegisteredPartType);
  }
  return { ...category, parts };
});

export const TRAY_CATALOG = {
  ...PART_CATALOG,
  rope: { name: 'Rope', description: 'Choose two ends to tie together. Tap any pulleys along the way.' },
  belt: { name: 'Belt', description: 'Connect a driving shaft to a driven hub.' },
  wire: { name: 'Wire', description: 'Connect a teal signal pin to a teal input jack.' },
  power: { name: 'Power Lead', description: 'Connect a gold plug to a generator or solar panel outlet.' },
};

export function isPullTarget(type: PartType) {
  return type === 'trapdoor' || type === 'bell' || type === 'bulb';
}

export function partDescription(spec: Pick<PartSpec, 'description' | 'signalTip'>, hasSignal: boolean) {
  return hasSignal && spec.signalTip ? `${spec.description} ${spec.signalTip}` : spec.description;
}

export function isSupply(type: PartType) {
  return type === 'generator' || type === 'solar_panel';
}

export function takesPower(type: PartType) {
  return type === 'motor' || type === 'fan' || type === 'magnet' || type === 'laser';
}

export function acceptsWire(part: Pick<PartInstance, 'type' | 'props'>): boolean {
  return !!PART_CATALOG[part.type].wireTarget && !isStrikeOnlyBell(part) && !part.props?.requiresPull;
}

export function getPartDimensions(type: PartType, props?: { width?: number }): {
  width: number;
  height: number;
  radius?: number;
} {
  const spec = PART_CATALOG[type];
  return {
    width: props?.width ?? spec.width,
    height: spec.height,
    radius: spec.radius,
  };
}

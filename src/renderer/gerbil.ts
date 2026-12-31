import { RuntimePartState } from '../types/game';
import { Pen } from './finishes';
import { LightPass, paintSprite } from './lighting';
import { getSprite } from './spriteAtlas';

// The animal stays upright. Footfalls are driven by shaft rotation, so the
// stride pauses and changes speed in sync with the belt.
export function drawRunner(c: Pen, state: RuntimePartState, pass: LightPass, lifted: boolean, icon: boolean) {
  const stride = Math.cos((state.spinAngle ?? 0) * 5);
  const reaching = state.powered && stride > 0;
  const runner = getSprite(!state.powered ? 'asleep' : reaching ? 'bound' : 'gather');
  if (!runner) return;
  c.save();
  if (state.flipped) c.scale(-1, 1);
  // The outstretched feet meet the tread higher up the curve.
  const w = runner.width / 4, h = runner.height / 4;
  if (!state.powered) c.translate(-2, 28.2);
  else c.translate(0, (reaching ? 25 : 27) - stride);
  c.rotate(reaching ? 0.06 : -0.04);
  paintSprite(c, runner, -w / 2, -h / 2, w, h, pass, 23, lifted, icon);
  c.restore();
}

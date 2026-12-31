import { RuntimePartState } from '../types/game';
import { Pen } from './finishes';
import { LightPass, paintSprite } from './lighting';
import { getSprite } from './spriteAtlas';

// The animal stays upright. Footfalls are driven by shaft rotation, so the
// stride pauses and changes speed in sync with the belt.
export function drawRunner(c: Pen, state: RuntimePartState, pass: LightPass, lifted: boolean, icon: boolean) {
  const phase = Math.abs(state.spinAngle ?? 0) * 5;
  const reaching = state.powered && Math.cos(phase) > 0;
  const runner = getSprite(!state.powered ? 'asleep' : reaching ? 'bound' : 'gather');
  if (!runner) return;
  c.save();
  if (state.flipped) c.scale(-1, 1);
  // Align the head between poses and raise the outstretched hind feet
  // to the curved inner edge of the wooden tread.
  if (!state.powered) {
    c.translate(-3, 30);
    c.rotate(-0.09);
    paintSprite(c, runner, -34, -17.5, 65, 34, pass, 23, lifted, icon);
  } else {
    c.translate(reaching ? 0 : -2, (reaching ? 26 : 28) - Math.cos(phase) * 1.45);
    c.rotate(reaching ? 0.22 + 0.045 * Math.sin(phase) : -0.035);
    const w = reaching ? 62 : 54;
    const h = w * runner.height / runner.width;
    paintSprite(c, runner, -w / 2, -h / 2, w, h, pass, 23, lifted, icon);
  }
  c.restore();
}

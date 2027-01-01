import { GEAR_PITCH, GEAR_TEETH } from '../engine/drives';
import { type BakedSprite, oval, paint, sheen } from './finishes';
import { getSprite } from './spriteAtlas';

let pulley: BakedSprite | undefined;

// A turned cheek inside the groove, with the original slotted axle exposed.
export function pulleySprite() {
  const wheel = getSprite('pulley'), stock = getSprite('brassBlank');
  if (!wheel || !stock) return wheel;
  return pulley ??= paint(48, 48, c => {
    c.drawImage(wheel, 0, 0, 48, 48);
    c.translate(24, 24);
    c.beginPath();
    c.arc(0, 0, 16.9, 0, 2 * Math.PI);
    c.arc(0, 0, 7.3, 0, 2 * Math.PI, true);
    c.clip('evenodd');
    c.drawImage(stock, -18, -18, 36, 36);
    const lathe = c.createRadialGradient(0, 0, 7, 0, 0, 17);
    lathe.addColorStop(0, '#59371599');
    lathe.addColorStop(0.18, '#7e551b44');
    lathe.addColorStop(0.6, '#e6b8701a');
    lathe.addColorStop(0.78, '#ffe8ad80');
    lathe.addColorStop(0.88, '#623b1da6');
    lathe.addColorStop(1, '#4d30093d');
    oval(c, 0, 0, 17, 17, lathe);
  });
}

let gear: BakedSprite | undefined;

// The two machined faces meet at the engraved line. Keep the rim on the
// simulation's pitch circle with tooth zero pointing right.
export function gearSprite() {
  if (gear) return gear;
  const face = getSprite('gearFace'), stock = getSprite('brassBlank');
  if (!face || !stock) return null;
  return gear = paint(92, 92, c => {
    c.translate(46, 46);
    const rim = new Path2D();
    const pitch = GEAR_PITCH / 2;
    const profile = [
      [-0.5, -4.7], [-0.33, -4.7], [-0.265, -3.8], [-0.218, 0],
      [-0.14, 3.6], [-0.11, 3.7], [0.11, 3.7], [0.14, 3.6],
      [0.218, 0], [0.265, -3.8], [0.33, -4.7],
    ];
    for (let n = 0; n < GEAR_TEETH; n++) {
      for (const [phase, rise] of profile) {
        const a = (n + phase) * 2 * Math.PI / GEAR_TEETH;
        rim.lineTo((pitch + rise) * Math.cos(a), (pitch + rise) * Math.sin(a));
      }
    }
    rim.closePath();
    // Leave the openings in the face clear all the way through the gear.
    rim.moveTo(32, 0);
    rim.arc(0, 0, 32, 0, 2 * Math.PI);
    c.lineJoin = 'round';
    c.save();
    c.translate(0, 0.35);
    c.fillStyle = sheen(c.createLinearGradient(-40, 0, 40, 0),
      ['#75461e', '#b98949', '#694124', '#9d6c32', '#694322']);
    c.fill(rim, 'evenodd');
    c.restore();
    c.save();
    c.clip(rim, 'evenodd');
    c.drawImage(stock, -45, -45, 90, 90);
    // Opposing lips on the rolled edges of each tooth.
    for (const shift of [0.65, -0.65]) {
      c.save();
      c.translate(shift, shift);
      c.strokeStyle = shift > 0 ? '#fff1c995' : '#61360f90';
      c.lineWidth = 0.8;
      c.stroke(rim);
      c.restore();
    }
    c.restore();
    c.beginPath();
    c.arc(0, 0, 34, 0, Math.PI * 2);
    c.clip();
    c.drawImage(face, -36, -36, 72, 72);
  });
}

let shear: BakedSprite | undefined;

// Register the source blade's slotted pivot (275,92) at the origin.
// Offset the finger loop to (-30,8) in the same frame as handlePosition.
export function shearSprite() {
  if (shear) return shear;
  const metal = getSprite('shear');
  if (!metal) return null;
  return shear = paint(104, 40, c => {
    c.translate(45, 20);
    c.save();
    c.translate(-30, 8);
    c.rotate(-Math.atan2(8, 24));
    c.drawImage(metal, 0, 0, 228, 182, -15.4, -10.6, 32, 21.2);
    c.drawImage(metal, 212, 46, 14, 90, 15, -5.3, 10.5, 10.6);
    c.restore();
    // The cutting edges overlap as the handles bottom out.
    c.rotate(0.055);
    c.drawImage(metal, 226, 44, 386, 96, -8.3, -6.6, 65.5, 13.2);
  });
}

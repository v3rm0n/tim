import { brass, paint, Pen, rect, screw, sheen, steel } from './finishes';

const jade = ['#b2d0c3', '#6fa29a', '#4b827c', '#2e605d', '#254a48'];
const rim = (c: Pen, y: number, height: number, colors = brass) =>
  sheen(c.createLinearGradient(0, y, 0, y + height), colors);

function bulb(on: boolean) {
  return paint(88, 60, c => {
    // The brass plunger stays above the socket when flipped. The beam
    // starts at the outermost edge of the glass, in line with the coil.
    rect(c, 13, 0, 6, 24, 2, sheen(c.createLinearGradient(13, 0, 19, 0), steel));
    rect(c, 9, 1, 14, 6, 2, rim(c, 1, 6));
    rect(c, 4, 11, 24, 38, 5, rim(c, 11, 38, jade));
    rect(c, 1, 10, 5, 40, 2, rim(c, 10, 40));
    screw(c, 15, 30, 4, true);
    for (let x = 25; x < 42; x += 4) rect(c, x, 16, 5, 28, 2, rim(c, 16, 28));
    const glass = new Path2D('M40 17 C49 16 49 6 64 6 A24 24 0 0 1 64 54 C49 54 49 44 40 43Z');
    c.fillStyle = sheen(c.createRadialGradient(62, 27, 1, 63, 30, 27), on ?
      ['#ffffff', '#fffad3', '#ffe794', '#e3a949'] : ['#fff8e793', '#fffcf0c4', '#d2d7ccca', '#938e7bce']);
    c.fill(glass);
    c.strokeStyle = on ? '#f5bf5b' : '#81745d';
    c.lineWidth = 1;
    c.stroke(glass);
    c.strokeStyle = on ? '#f8ae3f' : '#6e5c4a';
    c.lineWidth = 1.7;
    c.stroke(new Path2D('M40 24 L55 24 L65 19 M40 36 L55 36 L65 41'));
    c.strokeStyle = on ? '#ffffff' : '#ad6237';
    c.lineWidth = 2.4;
    c.lineJoin = 'round';
    c.stroke(new Path2D('M65 19 L70 22 L63 26 L70 30 L63 34 L70 38 L65 41'));
    c.strokeStyle = '#ffffffed';
    c.lineCap = 'round';
    c.lineWidth = 4;
    c.stroke(new Path2D('M54 15 Q64 8 73 14'));
    c.lineWidth = 1.6;
    c.stroke(new Path2D('M78 40 Q81 36 81 30'));
    rect(c, 37, 15, 5, 30, 1.6, rim(c, 15, 30, steel));
  });
}

function panel() {
  return paint(76, 64, c => {
    rect(c, 0, 2, 76, 62, 6, '#523c2a');
    rect(c, 0, 0, 76, 62, 6, sheen(c.createLinearGradient(4, 2, 58, 60), brass));
    rect(c, 4, 4, 68, 54, 2, '#322f29');
    rect(c, 5, 5, 66, 52, 2, '#c5c6b5');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
      const x = 6 + i * 16.4, y = 6 + j * 17;
      rect(c, x, y, 15.5, 16, 2, sheen(c.createLinearGradient(x, y, x + 8, y + 16),
        ['#40717a', '#27505e', '#183743', '#24444e']));
      for (let dy = 3; dy < 15; dy += 3) rect(c, x + 1, y + dy, 13.5, .45, .2, '#c4e5e972');
    }
    c.fillStyle = sheen(c.createLinearGradient(8, 5, 44, 58), ['#faffff33', '#f8ffff05', '#d4f1ff42']);
    c.fill(new Path2D('M5 5 H64 L27 57 H5Z'));
    for (const x of [3, 73]) for (const y of [3, 59]) screw(c, x, y, 1.65);
  });
}

export const clockworkMaterials = {
  solar_panel: panel,
  bulb: () => bulb(false), bulbOn: () => bulb(true),
};

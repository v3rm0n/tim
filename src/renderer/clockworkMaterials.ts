import { brass, oval, paint, Pen, rect, screw, sheen, steel } from './finishes';

const jade = ['#b2d0c3', '#6fa29a', '#4b827c', '#2e605d', '#254a48'];
const cherry = ['#ffb18a', '#db6c45', '#b13f27', '#782b22'];
const rim = (c: Pen, y: number, height: number, colors = brass) =>
  sheen(c.createLinearGradient(0, y, 0, y + height), colors);

function jackBox() {
  return paint(96, 76, c => {
    rect(c, 4, 8, 88, 66, 6, '#492f24');
    rect(c, 5, 7, 86, 64, 5, sheen(c.createLinearGradient(8, 3, 43, 74), jade));
    rect(c, 8, 7, 80, 5, 1, '#13231e6b');
    for (const x of [6, 82]) {
      rect(c, x, 8, 8, 62, 1, sheen(c.createLinearGradient(x, 0, x + 8, 0), brass));
      for (const y of [16, 62]) screw(c, x + 4, y, 2.4);
    }
    for (const x of [23, 73]) {
      c.save();
      c.translate(x, 38);
      c.fillStyle = rim(c, -10, 20, ['#ffe3a1', '#fff2be', '#dfa953']);
      c.fill(new Path2D('M0 -11 Q1 -2 7 0 Q1 2 0 11 Q-1 2 -7 0 Q-1 -2 0 -11Z'));
      c.restore();
    }
    rect(c, 1, 68, 94, 8, 3, rim(c, 68, 8));
    rect(c, 0, 0, 96, 10, 4, rim(c, 0, 10, cherry));
    rect(c, 1, 7, 94, 3, 1, rim(c, 7, 3));
    oval(c, 48, 39, 19, 19, '#183937');
    oval(c, 48, 38, 18.5, 18.5, sheen(c.createLinearGradient(33, 22, 61, 58), brass));
    oval(c, 48, 38, 15, 15, '#523722');
  });
}

function jackHead() {
  return paint(46, 44, c => {
    oval(c, 23, 26, 17, 17, sheen(c.createRadialGradient(16, 18, 1, 23, 26, 17),
      ['#ffe9c4', '#efc189', '#b87c49']));
    for (const x of [16, 30]) oval(c, x, 25, 2.4, 3.2, '#452e21');
    c.strokeStyle = '#7d361f';
    c.lineWidth = 1.4;
    c.stroke(new Path2D('M16 33 Q23 40 30 33'));
    oval(c, 23, 30, 4.6, 4, sheen(c.createRadialGradient(21, 28, .5, 23, 30, 5), cherry));
    rect(c, 8, 4, 30, 15, [12, 12, 0, 0], rim(c, 4, 15, jade));
    rect(c, 2, 14, 42, 5, 2, rim(c, 14, 5, cherry));
    oval(c, 23, 4, 4, 4, rim(c, 0, 8));
  });
}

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
  jack_box: jackBox, jackHead, solar_panel: panel,
  bulb: () => bulb(false), bulbOn: () => bulb(true),
};

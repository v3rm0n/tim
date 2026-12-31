import { brass, oval, paint, Pen, rect, screw, sheen } from './finishes';

// Rounded turned-wood surfaces, a darker bevel on the underside and a small
// varnish highlight on the upper left, like the wheel's wooden runner.
const maple = ['#ffc98d', '#db8a51', '#b55b32', '#753822'];
const ash = ['#e1d7c6', '#b2a497', '#8e8074', '#56463b'];
const ivory = ['#fffdf4', '#f7e5cd', '#ceb196', '#8e6e57'];
const rose = ['#fac4a9', '#df8d77', '#a75344'];

function bead(c: Pen, x: number, y: number, w: number, h: number, colors: string[]) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  oval(c, 0, 0, 1, 1, sheen(c.createRadialGradient(-.36, -.54, .02, -.08, -.12, 1.15), colors));
  c.restore();
}

function eye(c: Pen, x: number, y: number, r: number) {
  bead(c, x, y, r, r * 1.15, ['#85766a', '#362c25', '#1d1816']);
  oval(c, x - r * .26, y - r * .48, r * .32, r * .3, '#fffefa');
}

function whiskers(c: Pen, x: number, y: number, size: number) {
  for (const sign of [-1, 1]) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.sign(size) * 4, y + sign * .8, x + size, y + sign * 2.8);
    c.strokeStyle = '#533b2aab';
    c.lineWidth = .72;
    c.stroke();
  }
}

function cat() {
  return paint(80, 58, c => {
    c.lineCap = 'round';
    const tail = new Path2D('M26 39 Q9 42 7 28 C6 17 20 17 13 9');
    c.lineWidth = 9;
    c.strokeStyle = sheen(c.createLinearGradient(3, 0, 19, 3), maple);
    c.stroke(tail);
    c.lineWidth = 8.6;
    c.strokeStyle = '#fff0d9';
    c.stroke(new Path2D('M14 11 L13 9'));
    c.lineCap = 'butt';
    c.strokeStyle = '#8b452a';
    c.stroke(new Path2D('M7.1 30 L7.7 33 M8.7 22 L11 20'));
    bead(c, 37, 36, 24, 16, maple);
    bead(c, 47, 39, 12, 13, ivory);
    c.fillStyle = '#893d22aa';
    c.fill(new Path2D('M22 24 Q26 28 26 33 Q30 26 28 21 M32 20 Q36 26 35 29 Q40 23 38 20'));
    screw(c, 26, 40, 4, true);
    // A little enameled collar and a turned brass bell.
    rect(c, 40, 29, 21, 7, 3, sheen(c.createLinearGradient(40, 30, 60, 33),
      ['#1c4241', '#52958a', '#295e5b', '#163635']));
    bead(c, 56, 38, 4.2, 4.4, ['#fff6ca', '#e4b451', '#754628']);
    rect(c, 55.4, 39, 1.1, 3, .5, '#68401f');
    c.fillStyle = sheen(c.createLinearGradient(38, 0, 64, 15), maple);
    c.fill(new Path2D('M38 17 L37 3 Q37 0 40 2 L52 9 L65 2 Q68 0 68 4 L67 19Z'));
    c.fillStyle = '#a94835';
    c.fill(new Path2D('M40 11 L40 5 L47 10 M60 10 L65 5 L65 13Z'));
    bead(c, 53, 20, 17.5, 14.5, maple);
    c.fillStyle = '#87381996';
    c.fill(new Path2D('M46 7 L50 13 L50 6 M52 6 L55 12 L56 6 M58 6 L59 11 L62 8Z'));
    bead(c, 56, 26, 11, 7.5, ivory);
    eye(c, 51, 19, 2.5);
    eye(c, 64, 18.5, 2.25);
    bead(c, 60, 23.8, 2.8, 1.95, ['#bf7962', '#733d32', '#3c241f']);
    c.lineWidth = .85;
    c.strokeStyle = '#6e4633';
    c.stroke(new Path2D('M55 27 Q58 30 60 26 Q62 29 64 26'));
    whiskers(c, 64, 25, 13);
    whiskers(c, 52, 26, -15);
  });
}

function mouse() {
  return paint(58, 36, c => {
    c.lineCap = 'round';
    c.strokeStyle = '#895343';
    c.lineWidth = 2.8;
    const tail = new Path2D('M23 26 C10 35 0 30 3 21 C4 18 9 18 8 15');
    c.stroke(tail);
    c.strokeStyle = '#f1b296';
    c.lineWidth = 1.5;
    c.stroke(tail);
    bead(c, 26, 21, 15, 11, ash);
    bead(c, 32, 25, 11, 6, ivory);
    screw(c, 21, 24, 3, true);
    bead(c, 42, 10, 6, 6, ash);
    bead(c, 39, 18.8, 12, 9.3, ash);
    bead(c, 44, 23, 8, 4.8, ivory);
    bead(c, 31, 10, 8.8, 8.8, ash);
    bead(c, 31.7, 10.1, 5.9, 5.8, rose);
    eye(c, 43.5, 16.8, 2.25);
    bead(c, 52, 21.3, 2.5, 2.2, ['#fcc9af', '#ae5850', '#552b23']);
    whiskers(c, 47, 23, 10);
  });
}

function mouseHole(occupied: boolean) {
  return paint(68, 66, c => {
    const arch = (x: number, y: number, colors: string[]) =>
      rect(c, x, y, 68 - 2 * x, 64 - y, [34 - x, 34 - x, 2, 2], sheen(c.createLinearGradient(6, 8, 58, 58), colors));
    arch(2, 2, ['#804626', '#ba8654', '#694326']);
    arch(3, 1, ['#ffedcb', '#ce9458', '#e2b279', '#b37c4a']);
    arch(10, 9, ['#a06638', '#70482d', '#fff0be']);
    arch(12, 11, ['#211a15', '#392a21', '#654b36']);
    for (const x of [7, 61]) screw(c, x, 48, 3, true);
    screw(c, 34, 5, 2.5, true);
    if (occupied) {
      for (const x of [21, 47]) {
        bead(c, x, 38, 8, 8, ash);
        bead(c, x, 38, 5, 5, rose);
      }
      bead(c, 34, 50, 16, 15, ash);
      for (const x of [27, 41]) eye(c, x, 47, 2.4);
      bead(c, 34, 56, 9, 6, ivory);
      bead(c, 34, 53, 3, 2, rose);
    }
    rect(c, 0, 60, 68, 6, 2, sheen(c.createLinearGradient(0, 60, 0, 66), brass));
  });
}

function fishbowl() {
  return paint(70, 64, c => {
    const bowl = new Path2D('M14 7 C-5 25 0 52 16 59 H54 C70 52 75 25 56 7Z');
    c.fillStyle = sheen(c.createRadialGradient(22, 18, 2, 36, 28, 37),
      ['#ffffffe0', '#d2f3f48a', '#709ca38c', '#395d69c9']);
    c.fill(bowl);
    c.save();
    c.clip(bowl);
    rect(c, 1, 20, 68, 40, 0, sheen(c.createLinearGradient(5, 19, 26, 60),
      ['#ade1e0cc', '#74b6b9da', '#46848ee8', '#245767']));
    oval(c, 35, 20, 30, 3, '#c7ffffa6');
    // Glass pebbles and a copper goldfish.
    for (let i = 0; i < 10; i++) bead(c, 11 + i * 5.4, 54 + Math.sin(i * 4) * 2, 4, 3,
      i % 2 ? ['#efdaac', '#d19a61', '#73432e'] : ['#b2d8be', '#548b7b', '#28584e']);
    c.fillStyle = sheen(c.createLinearGradient(32, 26, 49, 45), ['#f69d43', '#e4582c', '#ad3923']);
    c.fill(new Path2D('M39 36 Q49 34 54 28 Q51 36 55 44 Q44 43 39 36 M27 31 Q30 24 40 27 L38 33Z'));
    bead(c, 32, 36, 11.6, 7.6, ['#ffd681', '#f48b34', '#df4d25', '#98291b']);
    eye(c, 26.4, 34.6, 1.6);
    c.fillStyle = '#ffeac5ac';
    c.fill(new Path2D('M31 29 Q35 35 30 43 L34 43 Q39 34 35 29Z'));
    bead(c, 16, 29, 2.2, 2.3, ['#ffffff', '#b6e2e0', '#5d9fa0']);
    bead(c, 21, 24, 1.45, 1.45, ['#ffffff', '#93b7b8']);
    c.restore();
    c.lineWidth = 1.2;
    c.strokeStyle = '#38525b99';
    c.stroke(bowl);
    c.lineCap = 'round';
    c.lineWidth = 4;
    c.strokeStyle = '#ffffffe5';
    c.stroke(new Path2D('M17 13 Q7 24 10 35'));
    c.lineWidth = 2;
    c.strokeStyle = '#ffffffab';
    c.stroke(new Path2D('M58 45 Q65 34 60 23'));
    rect(c, 10, 2, 50, 6, 3, sheen(c.createLinearGradient(0, 2, 0, 8), ['#89aeb2', '#fff', '#a8c6c4', '#47666d']));
    rect(c, 10, 57, 50, 7, 2, sheen(c.createLinearGradient(10, 0, 60, 0), brass));
  });
}

export const animalMaterials = {
  cat, mouse, fishbowl, mouse_hole: () => mouseHole(false), occupied: () => mouseHole(true),
  paw: () => paint(13, 8, c => bead(c, 6.5, 4, 6.5, 4, ivory)),
};

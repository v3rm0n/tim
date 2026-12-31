import { brass, oval, paint, Pen, rect, screw, sheen, steel } from './finishes';

const enamel = ['#224547', '#55908a', '#8db7a9', '#548b84', '#356764', '#21413e', '#416c63'];
const coral = ['#8c3523', '#dd6240', '#ffaf79', '#ed7b53', '#cf4d32', '#993320', '#c8603b'];

function barrel(c: Pen, x: number, y: number, w: number, h: number, colors: string[]) {
  rect(c, x, y, w, h, 2, sheen(c.createLinearGradient(0, y, 0, y + h), colors));
}

// The contact sits above the grip, twenty units behind the center.
function flashlight() {
  return paint(96, 48, c => {
    barrel(c, 1, 10, 70, 29, enamel);
    barrel(c, 0, 9, 8, 36, brass);
    rect(c, 0, 42, 10, 4, 1.5, '#39413b');
    for (let x = 10; x < 47; x += 3) {
      rect(c, x, 12, 1.2, 24, 0.6, '#122e2b61');
      rect(c, x + 1, 12, 0.7, 24, 0.3, '#e5f7df47');
    }
    barrel(c, 15, 7, 26, 6, steel);
    rect(c, 17, 0, 22, 10, [5, 5, 2, 2], sheen(c.createLinearGradient(17, 0, 39, 0), brass));
    rect(c, 19, 1, 18, 3, 1.5, '#ffdc7f');
    barrel(c, 48, 9, 6, 31, brass);
    c.fillStyle = sheen(c.createLinearGradient(0, 3, 0, 45), enamel);
    c.fill(new Path2D('M52 11 Q63 11 72 3 H89 V45 H72 Q63 37 52 37Z'));
    for (const x of [70, 74, 78]) barrel(c, x, 2, 2.5, 44, enamel);
    barrel(c, 83, 1, 10, 46, brass);
    barrel(c, 92, 3, 3, 42, steel);
    oval(c, 94, 24, 2, 18, '#ffe6ad');
    screw(c, 61, 24, 3, true);
  });
}

function magnifier() {
  return paint(76, 76, c => {
    c.save();
    c.translate(30, 30);
    c.rotate(Math.PI / 4);
    barrel(c, 26, -5, 15, 10, brass);
    barrel(c, 35, -7, 23, 14, enamel);
    for (const x of [34, 38, 56]) barrel(c, x, -7.5, 4, 15, brass);
    c.restore();
    // Two turned bezels around an actual translucent pane.
    c.lineWidth = 6;
    c.strokeStyle = sheen(c.createLinearGradient(8, 10, 50, 55), brass);
    c.beginPath();
    c.arc(30, 30, 27, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 1.6;
    c.strokeStyle = '#584127';
    c.beginPath();
    c.arc(30, 30, 23.8, 0, Math.PI * 2);
    c.stroke();
    oval(c, 30, 30, 23, 23, sheen(c.createRadialGradient(22, 20, 1, 30, 30, 24),
      ['#f9ffffa8', '#e3f7f675', '#a7e6eb61', '#529eae9c', '#20505fb8']));
    c.strokeStyle = '#ffffffed';
    c.lineCap = 'round';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(30, 30, 18, 3.55, 4.65);
    c.stroke();
    oval(c, 39, 45, 3.5, 1.8, '#faffffdc');
  });
}

function rocket() {
  return paint(40, 88, c => {
    const sides = (colors: string[]) => sheen(c.createLinearGradient(7, 0, 33, 0), colors);
    for (const sign of [-1, 1]) {
      c.save();
      c.translate(20, 0);
      c.scale(sign, 1);
      c.fillStyle = sheen(c.createLinearGradient(9, 0, 20, 0), enamel);
      c.fill(new Path2D('M9 42 Q21 52 19 86 H15 Q14 74 8 70Z'));
      rect(c, 13, 84, 7, 4, 1.2, sheen(c.createLinearGradient(13, 0, 20, 0), brass));
      c.restore();
    }
    rect(c, 17, 78, 6, 10, 3, sides(coral));
    oval(c, 20, 84, 4, 4, '#df4324');
    barrel(c, 12, 71, 16, 10, steel);
    rect(c, 7, 20, 26, 53, 5, sides(['#a89677', '#fdf9dd', '#fffff4', '#eee2cc', '#ccbaa2', '#a89a87']));
    c.fillStyle = sides(coral);
    c.fill(new Path2D('M7 25 Q8 11 20 0 Q32 11 33 25Z'));
    for (const y of [24, 70]) rect(c, 6, y, 28, 4, 1, sides(brass));
    for (const y of [56, 63]) rect(c, 7, y, 26, 5, 0, sides(coral));
    oval(c, 20, 41, 10, 10, sheen(c.createLinearGradient(13, 33, 27, 48), brass));
    oval(c, 20, 41, 7, 7, sheen(c.createRadialGradient(18, 38, 1, 20, 41, 8),
      ['#d7f0e9', '#66a7a5', '#245658', '#142c2c']));
    oval(c, 17, 38, 2, 1.2, '#fff');
  });
}

function bricks() {
  return paint(120, 40, c => {
    rect(c, 0, 0, 120, 40, 2, '#b8a18e');
    const faces = ['#c46746', '#b25a40', '#c97652', '#d08057', '#b46047'];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5; i++) {
        const left = i * 30 - (row === 1 ? 15 : 0);
        const x = Math.max(left, 0), y = row * 13 + 0.5;
        const w = Math.min(left + 30, 120) - x - 1;
        if (w <= 0) continue;
        rect(c, x, y, w, 12.5, 1.7, '#79412f');
        rect(c, x, y, w - 0.5, 10.6, 1.2, faces[(row * 2 + i) % faces.length]);
        rect(c, x + 1, y + 0.4, w - 2, 1, 0.5, '#ffdaab96');
        for (let chip = 0; chip < 7; chip++) {
          const seed = chip * 43 + row * 17 + i * 7;
          oval(c, x + 2 + (seed % (w - 4)), y + 2 + seed % 8, 0.9, 0.5, chip % 2 ? '#f5bc9166' : '#80463273');
        }
      }
    }
    c.strokeStyle = '#623926cb';
    c.lineWidth = 1.6;
    c.stroke(new Path2D('M54 0 L60 8 L56 13 L68 21 L61 26 L64 32 L59 40 M66 21 L75 17'));
  });
}

export const sparksMaterials = { flashlight, magnifier, rocket, brick_wall: bricks };

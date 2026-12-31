import { brass, oval, paint, rect, screw, sheen } from './finishes';

// The guard stays fixed on either side of the projected rotor.
export function fanBody() {
  return paint(76, 94, (ctx) => {
    const cream = ['#d3bfa2', '#fffaeb', '#f7eed7', '#ddc9aa', '#ac8d69'];
    const gold = sheen(ctx.createLinearGradient(10, 0, 15, 0), brass);

    // Cast enamel pedestal, with a tilt joint under the motor.
    ctx.fillStyle = sheen(ctx.createLinearGradient(18, 54, 34, 52), cream);
    ctx.fill(new Path2D('M19 48 H32 C32 82 40 77 48 84 H4 C14 77 19 82 19 48'));
    rect(ctx, 19, 47, 13, 8, 2, '#877053');
    rect(ctx, 20, 50, 11, 12, 4, sheen(ctx.createLinearGradient(20, 50, 31, 53), cream));
    screw(ctx, 25.5, 56.5, 2.4, true);
    rect(ctx, 2, 87, 50, 6, 2.8, '#5e4932');
    rect(
      ctx,
      1,
      82,
      52,
      10,
      5,
      sheen(ctx.createLinearGradient(2, 81, 3, 93), ['#eee1c5', '#fff9ec', '#e3cfae', '#ad8d6a'])
    );
    oval(ctx, 41, 82, 4.5, 1.8, sheen(ctx.createLinearGradient(37, 82, 46, 82), brass));

    // Horizontal motor housing and brass oscillation knob.
    rect(ctx, 11, 14, 3, 10, 0.6, gold);
    rect(ctx, 9.5, 13, 6, 2.5, 1, gold);
    rect(
      ctx,
      0.5,
      19,
      53,
      30,
      15,
      sheen(ctx.createLinearGradient(0, 19, 0, 49), [
        '#dfcdb0',
        '#fffbed',
        '#fffdf4',
        '#f3e8cd',
        '#decaad',
        '#a68963',
      ])
    );
    oval(ctx, 15, 27, 8, 1.5, '#ffffffaa');
    rect(ctx, 34, 19, 6, 30, 2, sheen(ctx.createLinearGradient(34, 0, 40, 0), brass));
    rect(ctx, 40, 30, 14, 9, 2, sheen(ctx.createLinearGradient(0, 30, 0, 39), brass));
    ctx.beginPath();
    ctx.ellipse(47, 34, 13, 30, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = '#876238';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  });
}

export function fanRotor() {
  return paint(58, 58, (ctx) => {
    ctx.translate(29, 29);
    const blade = new Path2D('M-3 -2 C-17 -12 -12 -27 0 -28 Q12 -29 14 -21 C16 -13 4 -14 3 0 Z');
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = sheen(ctx.createLinearGradient(-10, -22, 9, -15), [
        '#335352',
        '#609592',
        '#8dbbb1',
        '#3d7679',
        '#20484b',
      ]);
      ctx.fill(blade);
      ctx.rotate(Math.PI / 2);
    }
    oval(ctx, 0, 0, 6, 6, '#345e60');
  });
}

export function fanGuard() {
  return paint(76, 94, (ctx) => {
    const metal = sheen(ctx.createLinearGradient(43, 0, 64, 68), brass);
    function wire(path: Path2D, width: number) {
      ctx.lineWidth = width;
      ctx.strokeStyle = '#724c2a';
      ctx.stroke(path);
      ctx.lineWidth = width * 0.68;
      ctx.strokeStyle = metal;
      ctx.stroke(path);
    }
    const ribs = new Path2D();
    for (let i = 0; i < 10; i++) {
      const t = (i * Math.PI) / 5;
      const x = 16 * Math.cos(t),
        y = 33 * Math.sin(t);
      ribs.moveTo(52 + x, 34 + y);
      ribs.quadraticCurveTo(69 + x * 0.9, 34 + y * 0.78, 69, 34);
    }
    wire(ribs, 1.08);
    for (const [x, rx, ry] of [
      [52, 16, 33],
      [62, 12, 26],
    ]) {
      const rim = new Path2D();
      rim.ellipse(x, 34, rx, ry, 0, 0, Math.PI * 2);
      wire(rim, 2);
    }
    oval(ctx, 69, 34, 4.7, 9, '#794d26');
    oval(ctx, 68.6, 33.5, 4.1, 8.4, sheen(ctx.createLinearGradient(65, 26, 72, 41), brass));
  });
}

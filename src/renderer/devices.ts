import { brass, oval, paint, Pen, rect, screw, sheen, steel } from './finishes';
import { veneer } from './wood';

// Fine surface detail is baked into each atlas entry once, at 4x resolution.
function grain(ctx: Pen, w: number, h: number, strength = 21) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.drawImage(veneer(w, h, 4, strength), 0, 0, w, h);
  ctx.restore();
}

function magnet() {
  return paint(60, 64, (ctx) => {
    // Layer identical forged profiles for the back edge, bevel and enamel face.
    const u = new Path2D('M10 3 L7.8 32 A21 21 0 1 0 49.8 32 L47.6 3');
    ctx.lineJoin = 'round';
    function band(width: number, x: number, y: number, colors: string[]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.lineWidth = width;
      ctx.strokeStyle = sheen(ctx.createLinearGradient(0, 2, 55, 55), colors);
      ctx.stroke(u);
      ctx.restore();
    }
    band(15, 2.2, 3, ['#62281e', '#a23424', '#651710', '#8f2b1d', '#531b15']);
    band(15, 0, 0.8, ['#923728', '#671b13', '#bc4030', '#6e2019']);
    band(14.4, 0, 0, ['#ffb998', '#e86d4d', '#ffc19b', '#a3231c', '#8c2517']);
    band(12.6, 0.35, 0.6, ['#e86649', '#d33924', '#c43220', '#db4b32', '#b52a1c']);
    // The pole shoes share the slight inward lean of the arms.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(28.8 + side * 18.8, 1.4);
      ctx.rotate(-side * 0.076);
      rect(
        ctx,
        -7,
        1.7,
        16.65,
        14.2,
        0.8,
        sheen(ctx.createLinearGradient(0, 2, 0, 16), ['#a19990', '#67615b', '#89837a'])
      );
      rect(ctx, -7.5, 0, 15, 14.8, 0.85, '#5c5852');
      rect(
        ctx,
        -7.35,
        0,
        14.65,
        14.1,
        0.7,
        sheen(ctx.createLinearGradient(-7, 0, 7.5, 2), [
          '#f9f6ec',
          '#b1aea6',
          '#eae9e5',
          '#d7d4cb',
          '#96938e',
        ])
      );
      rect(ctx, -7, 0, 14, 1.2, 0.4, '#fffdf4');
      rect(ctx, -6.6, 14.8, 12.5, 0.8, 0.4, '#ff9974');
      ctx.restore();
    }
    grain(ctx, 60, 64, 8);
    // Recessed brass bezel for the powered indicator.
    oval(ctx, 30, 55, 4.1, 4.1, sheen(ctx.createLinearGradient(28, 51, 32, 59), brass));
    oval(ctx, 30, 55, 2.7, 2.7, '#6c2416');
    oval(ctx, 29, 54, 0.8, 0.6, '#ffc79e');
  });
}

function sensor() {
  return paint(48, 48, (ctx) => {
    const ring = (r: number, colors: string[]) =>
      oval(
        ctx,
        23,
        23,
        r,
        r,
        sheen(ctx.createLinearGradient(23 - r * 0.7, 23 - r * 0.7, 23 + r * 0.7, 23 + r * 0.7), colors)
      );
    oval(ctx, 24.7, 25, 22.8, 22.8, '#98611c');
    ring(22.8, ['#fff6b8', '#f7cb52', '#ac6a0d']);
    ring(21.3, ['#ffd969', '#eeb02c', '#d88c16']);
    grain(ctx, 48, 48, 13);
    ring(12, ['#965819', '#ba8528', '#fff095']);
    ring(10.7, brass);
    ring(9.4, ['#35281f', '#503023', '#624737']);
    oval(
      ctx,
      23,
      23,
      8.3,
      8.3,
      sheen(ctx.createRadialGradient(25, 27, 0, 23, 23, 9), [
        '#b73726',
        '#6c1723',
        '#290e19',
        '#130f15',
        '#976963',
      ])
    );
    oval(ctx, 20, 19.5, 2.2, 1.7, '#fff8efd9');
    oval(ctx, 23.5, 18.5, 0.8, 0.8, '#ffcfad');
  });
}

function laser() {
  return paint(84, 48, (ctx) => {
    rect(ctx, 17, 1, 48, 46, 4, sheen(ctx.createLinearGradient(0, 1, 0, 47), steel));
    rect(
      ctx,
      18,
      2,
      46,
      43,
      3,
      sheen(ctx.createLinearGradient(20, 0, 62, 7), ['#716a62', '#b7aea4', '#79736b'])
    );
    for (const x of [23, 59]) for (const y of [6, 41]) screw(ctx, x, y, 2.7);
    function barrel(x: number, width: number, height: number, colors = steel) {
      const top = 24 - height / 2;
      rect(ctx, x, top, width, height, 1.3, sheen(ctx.createLinearGradient(x, top, x, top + height), colors));
    }
    barrel(1, 82, 17);
    barrel(5, 68, 23);
    barrel(10, 58, 31, ['#574e46', '#adaba7', '#e4dfd5', '#a29b93', '#625b55', '#3a332e', '#736a60']);
    for (const x of [9, 13, 61, 65]) barrel(x, 2.5, 32);
    barrel(70, 3, 23, brass);
    barrel(80, 3.8, 16, ['#83251e', '#ff9573', '#ce2616', '#64140d']);
    grain(ctx, 84, 48, 23);
  });
}

export const devices = {
  magnet,
  sensor,
  laser,
};

import { FOCAL_LENGTH } from '../engine/laser';
import { LaserSegment } from '../types/game';
import { CONE_RADIUS, drawLamp, focusTexture } from './beamTextures';
import { oval, Pen, sheen } from './finishes';

// Suspended dust picks up the spill. Use simulation time so a pause
// freezes even the smallest flecks, and a reset replays the same drift.
function dust(c: Pen, length: number, time: number, seed: number) {
  c.save();
  for (let i = 1; i * 13 < length; i++) {
    const phase = i * 7.61 + seed;
    const x = i * 13 + 6 * Math.sin(i * 42.6) + 4 * Math.cos(phase + time);
    if (x + 5 > length) continue;
    const y = 16 * Math.sin(phase * 1.91) + 5 * Math.sin(i * 4 - time * 0.79);
    const r = 0.95 + 0.48 * Math.cos(i * 4.12);
    c.globalAlpha = 0.53 + 0.37 * Math.sin(phase - time * 1.4);
    oval(c, x, y, 2 * r, 2 * r, '#ffdc6b2b');
    oval(c, x, y, r, r, '#fffffa');
  }
  c.restore();
}

// Paint through the shadows but behind the hardware. The mirror, brass
// rim and anything that stops the ray keep their own silhouettes.
export function drawLightShafts(c: Pen, beams: LaserSegment[], time: number) {
  let distance = 0;
  for (const [i, s] of beams.entries()) {
    if (s.startsBeam) distance = 0;
    if (s.source === 'laser' && !s.lens) continue;
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    const length = Math.hypot(dx, dy);
    if (!length) continue;
    c.save();
    c.translate(s.x1, s.y1);
    c.rotate(Math.atan2(dy, dx));
    if (s.preview) c.globalAlpha = s.lens ? 0.4 : 0.23;
    if (s.lens) {
      // The glass can slide across the ray. Shear the fan from the
      // aperture to the fixed focus and crop it at any intervening part.
      const offset = ((s.lens.y - s.y1) * dx - (s.lens.x - s.x1) * dy) / length;
      c.transform(1, -offset / FOCAL_LENGTH, 0, 1, 0, offset);
      const cone = focusTexture(s.source === 'laser');
      c.drawImage(cone, 0, 0, cone.width * length / FOCAL_LENGTH, cone.height,
        0, -CONE_RADIUS, length, CONE_RADIUS * 2);
    } else if (s.source !== 'laser') {
      // Continue the falloff through each reflection. The initial overlap
      // reaches under the curved front of the glass.
      drawLamp(c, s.source, length, distance);
      if (!s.preview) dust(c, length, time, i * 4.7);
      distance += length;
    }
    if (s.preview) {
      c.globalAlpha = 1;
      c.strokeStyle = '#9b5b20d9';
      c.lineWidth = 1.65;
      c.lineCap = 'round';
      c.setLineDash([5, 7]);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(length, 0);
      c.stroke();
    }
    c.restore();
  }
}

function bloom(c: Pen, x: number, y: number, w: number, h: number, colors: string[]) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  c.fillStyle = sheen(c.createRadialGradient(0, 0, 0, 0, 0, 1), colors);
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// Register the luminous surfaces to the sprites so even a lamp right up
// against the frame has a lit reflector or globe.
export function drawFlashlightGlow(c: Pen) {
  bloom(c, 47, 0, 19, 26, ['#ffffff', '#fff9cf8a', '#ffc63700']);
  bloom(c, 44, 1, 4.5, 19, ['#ffffff', '#fffdefff', '#ffed81da', '#ffe36300']);
  bloom(c, 53, 0, 20, 12, ['#ffffffdd', '#ffffe679', '#ffe36300']);
}

export function drawBulbGlow(c: Pen) {
  bloom(c, 30, 0, 30, 25, ['#fffdf457', '#fff49f33', '#ffb32100']);
  bloom(c, 44, 0, 18, 30, ['#fffde6c8', '#ffed8878', '#ffb83400']);
  // The filament stays legible inside the curved reflection of the window.
  c.lineCap = 'round';
  c.lineWidth = 2.4;
  c.strokeStyle = sheen(c.createLinearGradient(22, -21, 38, -7), ['#ffffed00', '#ffffefcf', '#fffbe900']);
  c.beginPath();
  c.arc(18.5, 0, 19, -1.42, -0.4);
  c.stroke();
}

function illuminateLens(c: Pen, laser: boolean) {
  // A cool reflection survives at the top and bottom of the glass.
  // The bright crescent is on its exit side, facing the focus.
  c.save();
  c.beginPath();
  c.arc(0, 0, 25, 0, 2 * Math.PI);
  c.clip();
  const warm = laser ? '#ff704b' : '#ffd031';
  bloom(c, -23, 0, 14, 22, ['#fffefaec', warm + '55', warm + '00']);
  bloom(c, 6, 0, 51, 19, ['#ffffffe2', '#fafdff8a', warm + '37', warm + '00']);
  bloom(c, 22, 0, 13, 30, ['#ffffff', '#fffedda4', warm + '00']);
  c.lineWidth = 1.7;
  c.lineCap = 'round';
  c.strokeStyle = sheen(c.createLinearGradient(0, -19, 0, 19), ['#fff8c600', '#fffdf8', '#fff8c600']);
  c.beginPath();
  c.arc(0, 0, 22.8, -1, 1);
  c.stroke();
  c.restore();
  bloom(c, 27, 0, 10, 23, ['#fffde4d5', warm + '68', warm + '00']);
}

function focalSpot(c: Pen, preview: boolean, time: number) {
  if (preview) {
    c.strokeStyle = '#bf6322';
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(0, 0, 7, 0, 2 * Math.PI);
    c.stroke();
    oval(c, 0, 0, 2.5, 2.5, '#d5651f');
    return;
  }
  const r = 27 + Math.sin(time * 6) * 1.2;
  bloom(c, -12, 0, 30, 11, ['#fffddd94', '#ffd5534a', '#ffb91800']);
  bloom(c, 0, 0, r, r, ['#fffde4', '#ffb61ebb', '#ff8b194a', '#ff760016', '#ff860000']);
  const shine = ['#ffffff', '#fffee6ae', '#ffef9400'];
  bloom(c, 0, 0, 2, 15, shine);
  bloom(c, 0, 0, 13, 2, shine);
  bloom(c, 0, 0, 6, 6, ['#ffffff', '#fffffe', '#fff8bdab', '#ffd22600']);
}

// The fittings catch the light above their painted surfaces.
export function drawLightHighlights(c: Pen, beams: LaserSegment[], time: number) {
  for (const [i, s] of beams.entries()) {
    if (s.source === 'laser' && !s.lens) continue;
    const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
    if (s.lens && !s.preview) {
      c.save();
      c.translate(s.lens.x, s.lens.y);
      c.rotate(angle);
      illuminateLens(c, s.source === 'laser');
      c.restore();
    }

    const next = beams[i + 1];
    c.save();
    c.translate(s.x2, s.y2);
    c.rotate(angle);
    if (s.focused) {
      focalSpot(c, !!s.preview, time);
    } else if (!s.preview && s.hitReflect) {
      // The mirror bisects the incident and reflected directions.
      if (next && !next.startsBeam) c.rotate((Math.atan2(next.y2 - next.y1, next.x2 - next.x1) - angle) / 2);
      bloom(c, 0, 0, 31, 26, ['#fffef3', '#fff7b5ac', '#ffbd3700']);
      bloom(c, 0, 0, 24, 6, ['#ffffff', '#fffcefe0', '#fff59600']);
    } else if (!s.preview && !next?.lens) {
      bloom(c, 0, 0, 14, s.lens ? 12 : 26, ['#fffde3bc', '#ffd9526e', '#ffb83400']);
    }
    c.restore();
  }
}

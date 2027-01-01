import { portBox, wallSegments } from '../chassisGeometry';
import type { FactorySnapshot } from '../factorySimulation';
import { CHASSIS, MATERIALS, type Box, type Point, type WallConveyor } from '../types';

export interface Camera extends Point {
  scale: number;
}
type Cabinet = FactorySnapshot['cabinets'][number];
type Paint = string | CanvasGradient;

export function fitView(canvas: HTMLCanvasElement, scene: FactorySnapshot): Camera {
  const width =
    scene.bounds?.width ?? Math.max(...scene.cabinets.map((c) => c.x + CHASSIS[c.blueprint.chassis].width));
  const height = scene.bounds?.height ?? scene.gutterY ?? CHASSIS[scene.cabinets[0].blueprint.chassis].height;
  const scale = Math.min(canvas.clientWidth / (width + 210), canvas.clientHeight / (height + 210));
  return {
    scale,
    x: (canvas.clientWidth - width * scale) / 2,
    y: (canvas.clientHeight - height * scale) / 2,
  };
}

export function paintFactory(
  canvas: HTMLCanvasElement,
  scene: FactorySnapshot,
  camera: Camera,
  selected: string,
  preview?: {
    ramp?: Box;
    conveyor?: WallConveyor;
    slots?: (Box & { id: string })[];
    ghost?: Box & { valid: boolean; blueprint: Cabinet['blueprint'] };
  },
) {
  const g = canvas.getContext('2d')!;
  const ratio = Math.min(devicePixelRatio, 2);
  const W = canvas.clientWidth,
    H = canvas.clientHeight;
  if (!W || !H || !camera.scale) return;
  if (canvas.width !== Math.round(W * ratio) || canvas.height !== Math.round(H * ratio)) {
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
  }
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const brown = '#785132',
    dark = '#453628',
    steel = ['#e1e4dc', '#747d80', '#343638', '#8e9692'];
  const brass = ['#fff0bc', '#d5a755', '#94632e', '#e7c786'];
  const oak = ['#fff0c8', '#ebc895', '#d5a46d', '#ac7647'];
  function gradient(x: number, y: number, u: number, v: number, colors: string[]) {
    const fill = g.createLinearGradient(x, y, u, v);
    colors.forEach((c, i) => fill.addColorStop(i / (colors.length - 1), c));
    return fill;
  }
  function finish(fill: Paint, edge?: string, size = 1.6) {
    g.fillStyle = fill;
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = size;
      g.stroke();
    }
  }
  function rect(x: number, y: number, w: number, h: number, fill: Paint, edge?: string, r = 3, size = 1.6) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    finish(fill, edge, size);
  }
  function dot(x: number, y: number, r: number, fill: Paint, edge?: string) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    finish(fill, edge);
  }
  function line(color: Paint, width: number, ...points: number[]) {
    g.beginPath();
    g.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function shadow(amount: number, color = '#4f291568') {
    const d = amount * ratio * camera.scale;
    g.shadowColor = color;
    g.shadowBlur = d * 1.35;
    g.shadowOffsetX = d * 0.65;
    g.shadowOffsetY = d;
  }
  function screw(x: number, y: number, r = 5) {
    dot(x, y, r, gradient(x, y - r, x, y + r, brass), brown);
    line(brown, 1.5, x - r * 0.55, y + r * 0.55, x + r * 0.55, y - r * 0.55);
  }
  function label(name: string, x: number, y: number, w: number, h: number) {
    rect(
      x - w / 2,
      y - h / 2,
      w,
      h,
      gradient(x, y - h / 2, x, y + h / 2, ['#ffefbf', '#e3c18a', '#c59b5e']),
      brown,
      5,
    );
    g.font = 'bold ' + h * 0.58 + 'px "DM Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = dark;
    g.fillText(name, x, y + 1, w - 26);
    for (const sign of [-1, 1]) screw(x + sign * (w / 2 - 7), y, 3);
  }
  function beam(b: Box, colors = oak) {
    g.save();
    g.translate(b.x, b.y);
    g.rotate(b.angle ?? 0);
    let { width: w, height: h } = b;
    if (h > w) {
      g.rotate(Math.PI / 2);
      [w, h] = [h, w];
    }
    shadow(7);
    rect(-w / 2, -h / 2, w, h, gradient(0, -h / 2, 0, h / 2, colors), brown, 2);
    shadow(0);
    if (colors === oak)
      for (let j = 0; j < 3; j++) {
        const y = (j - 1) * h * 0.19;
        line('#985f312b', 1, -w * 0.46, y, w * 0.2, y + 1, w * 0.48, y - 1);
      }
    g.restore();
  }

  rect(0, 0, W, H, gradient(0, 0, W, H, ['#fff9ed', '#F2EADF', '#ded0ba']));
  g.save();
  g.translate(camera.x, camera.y);
  g.scale(camera.scale, camera.scale);
  const materialColors = {
    iron_nugget: ['#f5f8ff', '#64696c', '#21242a'],
    rubber_husk: ['#eaa17e', '#cb674a', '#93452e'],
    cured_rubber: ['#fff0b7', '#ff5526', '#a02110'],
    carbon_charge: ['#595552', '#302d2d', '#171615'],
    raw_geode: ['#b8a790', '#817062', '#524133'],
    raw_crystal: ['white', '#2edbcf', '#156661'],
    slag_gravel: ['#837d76', '#514e4a', '#312c27'],
  };
  function belt(b: WallConveyor) {
    g.save();
    g.translate(b.x, b.y);
    g.rotate(b.angle ?? 0);
    const half = b.width / 2,
      direction = Math.sign(b.strength ?? 1);
    shadow(8);
    rect(-half, -b.height / 2, b.width, 36, '#353733', dark, 16);
    shadow(0);
    const angle = scene.phase * Math.PI * 4 * direction;
    for (let i = -half + 18; i <= half - 14; i += 36) {
      dot(i, 11, 12, gradient(i, -1, i, 23, steel), dark);
      dot(i + 7 * Math.cos(angle), 11 + 7 * Math.sin(angle), 3, '#fff8df');
    }
    for (let i = -half + 30; i < half - 12; i += 54)
      line('#926630', 4, i, -34, i + direction * 10, -25, i, -16);
    g.restore();
  }
  const pitch = scene.bounds ? 80 : scene.cabinets.length > 1 ? 64 : 36;
  g.save();
  if (scene.bounds) {
    const { width: w, height: h } = scene.bounds;
    shadow(24);
    rect(-46, -46, w + 92, h + 92, gradient(0, -46, w, h, oak), brown, 9);
    shadow(0);
    for (const y of [-23, h + 23]) beam({ x: w / 2, y, width: w + 92, height: 46 });
    for (const x of [-23, w + 23]) {
      beam({ x, y: h / 2, width: 46, height: h });
      for (const y of [-23, h + 23]) screw(x, y, 10);
    }
    rect(0, 0, w, h, gradient(0, 0, w, h, ['#fff8ed', '#F2EADF', '#eaddcb']), brown);
    g.clip();
    rect(0, 0, w, h, gradient(0, 0, 0, 60, ['#5a361b45', '#5a361b00']));
  }
  const left = -camera.x / camera.scale,
    top = -camera.y / camera.scale;
  for (let x = Math.floor(left / pitch) * pitch; x < left + W / camera.scale; x += pitch)
    for (let y = Math.floor(top / pitch) * pitch; y < top + H / camera.scale; y += pitch) {
      dot(x, y + 1.6, pitch * 0.105, '#fffaf0');
      dot(x, y, pitch * 0.095, '#947960');
      dot(x, y - 1, pitch * 0.073, '#624833');
    }
  g.restore();
  for (const f of scene.feeders ?? []) {
    const { x, y } = f;
    shadow(9);
    rect(x - 39, -38, 78, y + 38, gradient(x - 39, 0, x + 39, 0, brass), brown, 6);
    shadow(0);
    beam({ x, y, width: 96, height: 13 }, brass);
    const width = Math.max(112, f.feed.length * 33 + 18);
    rect(x - width / 2, -48, width, 43, gradient(0, -48, 0, -5, brass), brown, 12);
    f.feed.forEach((kind, i) => {
      const cx = x + (i - (f.feed.length - 1) / 2) * 33;
      dot(cx, -27, 13, gradient(cx - 6, -40, cx + 6, -14, materialColors[kind]), dark);
    });
  }
  for (const b of scene.conveyors ?? []) belt(b);
  for (const ramp of scene.ramps) beam(ramp);
  let previousRight = -Infinity;
  for (const b of [...scene.catchers].sort((a, b) => a.x - b.x)) {
    const x = b.x - b.width / 2,
      y = b.y - b.height / 2;
    for (let i = 0; i <= 8; i++)
      line('#98682f', 4, x + (i * b.width) / 8, y, x + b.width * (0.1 + 0.1 * i), y + b.height);
    for (let i = 0; i <= 4; i++)
      line(
        '#b38849',
        4,
        x + i * b.width * 0.025,
        y + (i * b.height) / 4,
        x + b.width * (1 - i * 0.025),
        y + (i * b.height) / 4,
      );
    beam({ ...b, y, height: 10 }, brass);
    const counts = scene.caught[b.id] ?? {};
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    if (!scene.bounds) {
      label(b.id + ' · ' + total, b.x, y + b.height, Math.max(112, b.width * 0.88), 34);
      continue;
    }
    const count = b.expectedKind ? (counts[b.expectedKind] ?? 0) : total;
    const wrong = count !== total;
    const met = !!b.targetCount && count >= b.targetCount;
    const edge = wrong ? '#ab3628' : met ? '#13694f' : b.isScrapSink ? '#916935' : '#385556';
    if (wrong) rect(x, y, b.width, b.height, '#c5372820', edge, 10, 6);
    if (scene.catcherShutters?.[b.id]) {
      g.save();
      rect(x - 5, y - 14, b.width + 10, 28, '#edc571', brown, 6);
      g.clip();
      for (let i = x - 26; i < x + b.width; i += 28) line('#bc3827', 13, i, y + 14, i + 24, y - 14);
      g.restore();
    }
    const text =
      (wrong ? '! ' : met ? '✓ ' : '') +
      (b.label ?? b.id) +
      ' ' +
      count +
      (b.targetCount ? '/' + b.targetCount : '');
    const font = Math.min(36, Math.max(24, 12 / camera.scale));
    g.font = 'bold ' + font + 'px "DM Sans", sans-serif';
    const width = g.measureText(text).width + 36;
    const cx = Math.max(previousRight + width / 2 + 12, b.x);
    previousRight = cx + width / 2;
    const cy = scene.bounds.height + 8;
    line(edge, 4, b.x, y + b.height, cx, cy);
    rect(
      cx - width / 2,
      cy - 30,
      width,
      60,
      wrong || met ? edge : b.isScrapSink ? '#f6e4be' : '#fffcf5',
      edge,
      30,
      3,
    );
    g.fillStyle = wrong || met ? 'white' : edge;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText(text, cx, cy + 1);
  }
  if (scene.gutterY && !scene.bounds) {
    beam({ x: 1200, y: scene.gutterY, width: 2520, height: 38, angle: 0.018 }, brass);
    label('RECOVERY', 2220, scene.gutterY + 18, 208, 42);
  }

  function fixture(f: Cabinet['fixtures'][number], c: Cabinet) {
    const { width: w, height: h, x, y } = f;
    g.save();
    g.translate(x, y);
    g.rotate(f.angle ?? 0);
    switch (f.kind) {
      case 'magnet':
        rect(-w / 2, -h / 2, w, h, '#76c9c21c', '#43878145', 28);
        for (let i = 1; i <= 3; i++) {
          g.beginPath();
          g.ellipse(-35, 0, 30 + i * 23, 22 + i * 19, 0, 0, Math.PI * 2);
          g.strokeStyle = '#397a783d';
          g.lineWidth = 2;
          g.stroke();
        }
        g.rotate(-0.16);
        g.beginPath();
        g.moveTo(-44, -36);
        g.lineTo(9, -36);
        g.arc(9, 0, 36, -Math.PI / 2, Math.PI / 2);
        g.lineTo(-44, 36);
        shadow(7);
        g.strokeStyle = '#7a3626';
        g.lineWidth = 25;
        g.stroke();
        shadow(0);
        g.strokeStyle = gradient(-30, -44, 30, 40, ['#fa8763', '#bd372c', '#902920']);
        g.lineWidth = 21;
        g.stroke();
        for (const y of [-36, 36]) rect(-57, y - 12, 22, 24, gradient(0, y - 12, 0, y + 12, steel), brown, 2);
        break;
      case 'pressure_switch': {
        const gate = c.fixtures.find((a) => a.signal === f.id);
        const color = f.active ? '#1eebbd' : '#448d86';
        if (gate)
          line(
            color,
            5,
            0,
            0,
            -x + 65,
            0,
            -x + 65,
            gate.y - y + 30,
            gate.x - x,
            gate.y - y + 30,
            gate.x - x,
            gate.y - y,
          );
        if (f.active) shadow(12, color);
        rect(-w / 2, -h / 2, w, h, f.active ? '#38dfac40' : '#49888310', color, 15);
        rect(-36, -9, 72, 18, color, dark, 8);
        break;
      }
      case 'focal_lamp':
        g.beginPath();
        g.moveTo(-44, -h);
        g.lineTo(44, -h);
        g.lineTo(w / 2, h / 2);
        g.lineTo(-w / 2, h / 2);
        finish(gradient(0, -h, 0, h / 2, ['#fffdda', '#ffbf4150']));
        line(brown, 8, 0, -y, 0, -h - 30);
        shadow(22, '#ffb116');
        dot(0, -h, 26, '#fff6ac');
        shadow(0);
        rect(-52, -h - 38, 104, 40, gradient(-52, 0, 52, 0, brass), brown, 12);
        break;
      case 'conveyor':
        rect(-w / 2, -h / 2, w, h + 16, '#3f403e', brown, 15);
        for (let i = -w / 2 + 16; i <= w / 2 - 16; i += 32) {
          dot(i, 8, 12, gradient(i, -4, i, 20, steel), dark);
          const a = scene.phase * Math.PI * 4;
          dot(i + 7 * Math.cos(a), 8 + 7 * Math.sin(a), 3, '#fff4d5');
        }
        break;
      case 'cam_hammer':
        rect(-10, -y, 20, y, gradient(-10, 0, 10, 0, steel), dark);
        dot(0, 165 - y, 48, gradient(-48, 0, 48, 0, brass), brown);
        line(
          dark,
          11,
          0,
          165 - y,
          33 * Math.cos(scene.phase * 2 * Math.PI),
          165 - y + 33 * Math.sin(scene.phase * 2 * Math.PI),
        );
        screw(0, 165 - y, 11);
        beam({ ...f, x: 0, y: 0, angle: 0 }, steel);
        break;
      default:
        beam(
          { ...f, x: 0, y: 0, angle: 0 },
          f.kind === 'anvil' ? steel : f.kind === 'input_gate' ? brass : oak,
        );
        for (const sign of [-1, 1]) screw(sign * (w / 2 - 10), 0, 3.5);
    }
    g.restore();
  }

  for (const c of scene.cabinets) {
    const bp = c.blueprint,
      { width: w, height: h } = CHASSIS[bp.chassis];
    g.save();
    g.translate(c.x, c.y);
    if (c.id === selected) rect(-34, -34, w + 68, h + 68, 'transparent', '#29867e', 15, 4);
    shadow(23);
    rect(-18, -18, w + 36, h + 36, '#ddc092', brown, 8);
    shadow(0);
    rect(0, 0, w, h, gradient(0, 0, w, h, ['#a77c59', '#dcc19f', '#e3cfb2', '#bf976f']), brown);
    for (let y = 10; y < h; y += 7) line('#82552316', 1, 0, y, w * 0.35, y + 2 * Math.sin(y), w, y);
    rect(0, 0, w, h, gradient(0, 0, 0, 54, ['#4a281d75', '#ffffff00']));
    for (const f of c.fixtures) if (f.kind === 'pressure_switch') fixture(f, c);
    for (const f of c.fixtures) if (f.kind !== 'pressure_switch') fixture(f, c);
    rect(0, 0, w, h, gradient(0, 0, w, h, ['#ffffff3b', '#ffffff08', '#65b9c216']), '#fff9e280', 5, 5);
    for (const b of wallSegments(bp)) beam(b);
    for (const p of bp.ports) {
      const b = portBox(bp, p);
      g.save();
      g.translate(b.x, b.y);
      if (b.height > b.width) g.rotate(Math.PI / 2);
      const r = p.width / 2;
      rect(-r, -19, p.width, 38, gradient(-r, 0, r, 0, brass), brown);
      for (const y of [-20, 20]) rect(-r - 6, y - 4, p.width + 12, 8, gradient(-r, 0, r, 0, brass), brown);
      if (c.shutters[p.id]) {
        rect(-r, -17, p.width, 34, '#f3c778', brown, 0);
        g.clip();
        for (let i = -r - 20; i < r; i += 22) line('#be4131', 11, i, 19, i + 34, -19);
      }
      g.restore();
    }
    for (const x of [-12, w + 12])
      for (const y of [-12, h + 12]) {
        const dx = x < 0 ? 34 : -34,
          dy = y < 0 ? 34 : -34;
        line(brown, 24, x + dx, y, x, y, x, y + dy);
        line('#d5ae6d', 21, x + dx, y, x, y, x, y + dy);
        screw(x + dx, y);
        screw(x, y + dy);
      }
    const large = scene.cabinets.length > 1;
    const plateWidth = large ? Math.min(w - 220, 272) : 180;
    label(bp.name, w - 42 - plateWidth / 2, -12, plateWidth, large ? 44 : 32);
    const pulse = Math.sin(scene.tick * 0.16);
    const color = {
      running: '#35db80',
      blocked: '#ffb11a',
      starved: '#756956',
      relieving: pulse > 0 ? '#29dbcf' : '#ecc668',
      jammed: pulse > 0 ? '#ff3822' : '#ffa62c',
    }[c.pilot];
    dot(w - 40, 41, 31, gradient(w - 65, 15, w - 20, 69, brass), brown);
    if (c.pilot !== 'starved') shadow(14, color);
    dot(w - 40, 41, 22, color, dark);
    shadow(0);
    if (c.pilot !== 'starved') dot(w - 47, 33, 7, '#ffffffaa');
    g.restore();
  }

  for (const item of scene.items) {
    const { kind, x, y, heatSec } = item,
      r = MATERIALS[kind].radius;
    const colors = materialColors[kind];
    g.save();
    g.translate(x, y);
    if (heatSec > 0) {
      const halo = g.createRadialGradient(0, 0, r, 0, 0, r * 2.7);
      halo.addColorStop(0, 'rgba(255,154,10,' + Math.min(1, heatSec / 2) + ')');
      halo.addColorStop(1, '#ff970000');
      dot(0, 0, r * 2.7, halo);
    }
    shadow(4);
    if (kind === 'raw_crystal' || kind === 'raw_geode') {
      g.rotate(item.angle);
      const n = kind === 'raw_crystal' ? 5 : 8;
      for (let i = 0; i < n; i++) {
        g.beginPath();
        g.moveTo(-r * 0.3, -r * 0.25);
        for (const j of [i, i + 1])
          g.lineTo(r * Math.cos((j * 2 * Math.PI) / n), r * Math.sin((j * 2 * Math.PI) / n));
        finish(colors[i % 3]);
        shadow(0);
      }
      if (kind === 'raw_crystal') {
        line('white', 2, 0, -15, 0, -3);
        line('white', 2, -6, -9, 6, -9);
      }
    } else {
      const fill = g.createRadialGradient(-r * 0.36, -r * 0.45, 0, 0, 0, r);
      colors.forEach((c, i) => fill.addColorStop(i / 2, c));
      dot(0, 0, r, fill, dark);
      shadow(0);
      if (kind === 'cured_rubber') dot(0, 0, r * 0.73, 'transparent', '#ffcf80');
    }
    g.restore();
  }
  if (preview?.conveyor) {
    g.save();
    g.globalAlpha = 0.6;
    belt(preview.conveyor);
    g.restore();
  }
  if (preview?.ramp) beam(preview.ramp, ['#fffcea', '#ffdfab', '#be8954']);
  for (const slot of preview?.slots ?? []) {
    g.save();
    g.setLineDash([9 / camera.scale, 5 / camera.scale]);
    rect(slot.x, slot.y, slot.width, slot.height, '#defbf396', '#19766f', 14, 2 / camera.scale);
    g.setLineDash([]);
    label(slot.id + ' · Sorter', slot.x + slot.width / 2, slot.y + slot.height / 2, 420, 86);
    g.restore();
  }
  if (preview?.ghost) {
    const { x, y, width, height, valid, blueprint } = preview.ghost;
    g.save();
    g.translate(x, y);
    rect(
      0,
      0,
      width,
      height,
      valid ? '#a1e4d7ae' : '#ffb9a499',
      valid ? '#176960' : '#a73a24',
      12,
      2 / camera.scale,
    );
    g.globalAlpha = 0.65;
    for (const b of wallSegments(blueprint)) beam(b);
    for (const f of blueprint.fixtures) beam(f, brass);
    g.restore();
  }
  g.restore();
}

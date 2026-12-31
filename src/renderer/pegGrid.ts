import { BOARD_HEIGHT, BOARD_WIDTH, PEG_SPACING, Point } from '../types/game';

// The art has 46 columns by 25 rows. The editor's 20-unit placement snap
// stays independent so existing builds keep their positions and rotations.
function axis(size: number, count: number) {
  return Array.from({ length: count }, (_, i) => size / 2 + (i - (count - 1) / 2) * PEG_SPACING);
}
export const holeX = axis(BOARD_WIDTH, 46);
export const holeY = axis(BOARD_HEIGHT, 25);

function indexOfNearest(axis: number[], value: number) {
  return Math.max(0, Math.min(axis.length - 1, Math.round((value - axis[0]) / PEG_SPACING)));
}

export function nearestPegHole(x: number, y: number): Point {
  return { x: holeX[indexOfNearest(holeX, x)], y: holeY[indexOfNearest(holeY, y)] };
}

// Slide the support along the underside of a shelf to find an exposed
// hole. Position the screw first, then project its foot back onto the shelf.
export function shelfMount(
  center: Point,
  angle: number,
  width: number,
  underside: number,
  side: -1 | 1,
  clearance: number
) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const reach = Math.max(0, width / 2 - 9);
  const inset = Math.min(reach, width * 0.34);
  const target = underside + clearance;
  const col = indexOfNearest(holeX, center.x + c * side * inset - s * target);
  const row = indexOfNearest(holeY, center.y + s * side * inset + c * target);
  let best = Infinity;
  let hole = { x: holeX[col], y: holeY[row] };
  let foot = side * inset;
  for (let i = Math.max(0, col - 1); i <= Math.min(col + 1, holeX.length - 1); i++) {
    for (let j = Math.max(0, row - 1); j <= Math.min(row + 1, holeY.length - 1); j++) {
      const dx = holeX[i] - center.x,
        dy = holeY[j] - center.y;
      const along = side * (dx * c + dy * s);
      const depth = dy * c - dx * s;
      const cost =
        Math.abs(depth - target) +
        Math.abs(along - inset) * 0.52 +
        Math.max(0, underside + 7 - depth) * 3 +
        Math.max(0, along - reach) * 2 +
        Math.max(0, 7 - along) * 4;
      if (cost < best) {
        best = cost;
        hole = { x: holeX[i], y: holeY[j] };
        foot = side * Math.min(reach, Math.max(0, along));
      }
    }
  }
  return {
    hole,
    anchor: {
      x: center.x + c * foot - s * (underside - 3),
      y: center.y + s * foot + c * (underside - 3),
    },
  };
}

// The barrel has two mounting tabs. Prefer parallel feet below the plate,
// but allow either tab to use the opposite edge near the board frame.
export function laserMounts(center: Point, angle: number, clearance: number) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const col = indexOfNearest(holeX, center.x);
  const row = indexOfNearest(holeY, center.y);
  const mounts: { anchor: Point; hole: Point }[] = [];

  for (const side of [-1, 1]) {
    let best = Infinity;
    let support;
    for (let i = Math.max(0, col - 2); i <= Math.min(col + 2, holeX.length - 1); i++) {
      for (let j = Math.max(0, row - 2); j <= Math.min(row + 2, holeY.length - 1); j++) {
        const x = holeX[i],
          y = holeY[j];
        if (mounts[0]?.hole.x === x && mounts[0].hole.y === y) continue;
        const along = (x - center.x) * c + (y - center.y) * s;
        const depth = (y - center.y) * c - (x - center.x) * s;
        if (Math.abs(depth) < 27) continue; // Leave the screw clear of the 46px plate.
        const cost =
          Math.abs(Math.abs(depth) - (22 + clearance)) + Math.abs(along - 21 * side) + (depth < 0 ? 14 : 0);
        if (cost >= best) continue;
        best = cost;
        const foot = side * Math.max(7, Math.min(28, along * side));
        const inset = Math.sign(depth) * 10;
        support = {
          hole: { x, y },
          anchor: { x: center.x + c * foot - s * inset, y: center.y + s * foot + c * inset },
        };
      }
    }
    if (support) mounts.push(support);
  }
  return mounts;
}

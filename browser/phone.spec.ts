import { expect, test, type Locator, type Page } from '@playwright/test';
import { BOARD_HEIGHT, FRAME_THICKNESS } from '../src/types/game';

test.use({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true });

const button = (page: Page | Locator, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });

async function puzzle(page: Page, name: RegExp) {
  await page.goto('/');
  const tile = button(page.locator('.level-tiles'), name);
  if (await tile.isDisabled()) await page.keyboard.type('iddqd');
  await tile.tap();
  await expect(button(page, 'Play')).toBeEnabled();
}

async function boardPoint(page: Page, x: number, y: number) {
  const box = await page.locator('.playfield canvas').boundingBox();
  if (!box) throw Error('Board is missing');
  return { x: box.x + box.width * x / 1280, y: box.y + box.height * y / 720 };
}

async function tapBoard(page: Page, x: number, y: number) {
  const point = await boardPoint(page, x, y);
  await page.touchscreen.tap(point.x, point.y);
}

// Exercise touch pointer capture and cancellation, including a finger leaving the tray.
async function swipe(page: Page, start: { x: number; y: number }, dx: number, dy: number, cancel = false) {
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    for (let i = 1; i <= 6; i++) {
      const point = { x: start.x + dx * i / 6, y: start.y + dy * i / 6 };
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
    }
    // Hold the finger still before lifting. Linux Chromium treats a fast release
    // as a fling and can suppress the click from the next tap.
    if (!cancel) await page.waitForTimeout(120);
    await session.send('Input.dispatchTouchEvent', { type: cancel ? 'touchCancel' : 'touchEnd', touchPoints: [] });
  } finally {
    await session.detach();
  }
}

test('the code button unlocks all puzzles on touch and the flag shows the current code', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await button(page, 'Enter level code').tap();
  const code = page.getByRole('textbox', { name: 'Level code' });
  await code.fill('iddqd');
  await button(page, 'Unlock').tap();
  await expect(page.getByRole('status')).toContainText('All levels unlocked');
  await page.setViewportSize({ width: 568, height: 320 });
  await button(page, '46–60').tap();
  await button(page.locator('.level-tiles'), /the indirect masterpiece/i).tap();
  await button(page, 'Goal and hint').tap();
  await expect(page.getByRole('dialog')).toContainText('Level 60 · Code CHAIN');
});

test('triple tapping the game name opens the debug menu on a small landscape phone', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/');
  await page.keyboard.type('iddqd');
  const title = page.getByRole('heading', { name: 'The Indirect Method' });
  await title.tap();
  await title.tap();
  await expect(page.getByRole('dialog')).toBeHidden();
  await title.tap();
  const debug = page.getByRole('dialog', { name: 'Debug menu' });
  await expect(debug).toBeInViewport({ ratio: 1 });
  await button(debug, 'Reset game state').tap();
  await expect(button(page, 'Reset game')).toBeInViewport({ ratio: 1 });
  await button(page, 'Reset game').tap();
  await expect(page.locator('.level-lock')).toHaveCount(59);
  await expect(page.getByRole('status')).toHaveText('Game state reset');
});

test('level ranges and the code, sandbox and sound buttons fit narrow pickers', async ({ page }) => {
  // Leave the longest title (level 60, save ID 20) on the play button.
  await page.addInitScript(() => localStorage.setItem('tim_completed_levels_v1',
    JSON.stringify(Array.from({ length: 60 }, (_, i) => i + 1).filter(id => id !== 20))));
  await page.goto('/');
  await page.locator('.menu-tools').waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[320, 568], [430, 280], [551, 320], [568, 320], [600, 320], [667, 375], [760, 390], [844, 390]]) {
    await page.setViewportSize({ width, height });
    const buttons = page.locator('.menu-header button:visible');
    expect(await buttons.evaluateAll(nodes => nodes.every(node => {
      const rect = node.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= innerWidth && node.scrollWidth <= node.clientWidth;
    })), `${width} × ${height}`).toBe(true);
    await expect(button(page, 'Enter level code')).toBeInViewport({ ratio: 1 });
    await expect(button(page, 'The Indirect Method')).toBeInViewport({ ratio: 1 });
  }
});

test('touch placement guides follow the snapped center and respect the saved switch', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await puzzle(page, /first roll/i);
  const session = await page.context().newCDPSession(page);
  const touch = async (x: number, y: number) => session.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [await boardPoint(page, x, y)],
  });
  const release = () => session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const guides = page.locator('.placement-guides path');
  const expectGuides = async (x: number, y: number) => {
    const center = await boardPoint(page, x, y);
    const frame = (await page.locator('.workshop-backdrop').boundingBox())!;
    const field = (await page.locator('.playfield').boundingBox())!;
    const floor = field.y + field.height * (1 - FRAME_THICKNESS / BOARD_HEIGHT);
    // Check both axes at the inner edge of the fixed frame. The center can
    // fall in a dash gap, so use the horizontal start and vertical end.
    await expect.poll(() => guides.evaluate((path: SVGPathElement) => {
      if (!path.hasAttribute('d')) return [];
      const axes = path.getBoundingClientRect();
      const screen = path.getScreenCTM()!;
      const first = path.getPointAtLength(0).matrixTransform(screen);
      const last = path.getPointAtLength(path.getTotalLength()).matrixTransform(screen);
      return [axes.left, axes.top, axes.right, axes.bottom, last.x, first.y].map(Math.round);
    })).toEqual([frame.x + 5, frame.y + 5, frame.x + frame.width - 5, floor,
      center.x, center.y].map(Math.round));
  };
  await button(page, /plank, 2 remaining/i).tap();
  await touch(526, 346);
  await expectGuides(520, 340);
  await expect(guides).toHaveCSS('stroke-linecap', 'round');
  await expect(guides).toHaveAttribute('stroke-dasharray', /\d+ \d+/);
  await release();
  await expect(guides).not.toHaveAttribute('d');
  await touch(460, 340); // Grab the plank left of center.
  await expectGuides(520, 340);
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove', touchPoints: [await boardPoint(page, 660, 440)],
  });
  await expectGuides(720, 440);
  await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await expect(guides).not.toHaveAttribute('d');
  await button(page, 'Zoom').tap();
  await expect(page.locator('.playfield canvas')).toHaveAttribute('data-zoomed', 'true');
  await touch(460, 340);
  await expectGuides(520, 340);
  await release();
  await button(page, 'Workshop menu').tap();
  const toggle = button(page, 'Placement guides');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.tap();
  await expect(button(page, 'Ball ghost trails')).toHaveAttribute('aria-pressed', 'true');
  await puzzle(page, /first roll/i);
  await button(page, 'Workshop menu').tap();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await button(page, 'Close').tap();
  await touch(460, 340);
  await expect(button(page, 'Done')).toBeVisible();
  await expect(guides).not.toHaveAttribute('d');
  await release();
  await session.detach();
});

test('First Roll keeps its ramps in portrait when detached sprite canvases draw blank', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.addInitScript(() => {
    // Simulate losing the small canvas sources while the full board and image assets still draw.
    const ctx = CanvasRenderingContext2D.prototype;
    ctx.drawImage = new Proxy(ctx.drawImage, {
      apply(draw, target, args) {
        const source = args[0];
        if (source instanceof HTMLCanvasElement && !source.isConnected && source.height < 720) return;
        return Reflect.apply(draw, target, args);
      },
    });
  });
  await puzzle(page, /first roll/i);
  const plank = button(page, /plank, 2 remaining/i);
  const tray = (await plank.boundingBox())!;
  const start = { x: tray.x + tray.width / 2, y: tray.y + tray.height / 2 };
  const drop = await boardPoint(page, 520, 340);
  await swipe(page, start, drop.x - start.x, drop.y - start.y);
  await expect(button(page, /plank, 1 remaining/i)).toBeVisible();
  const artwork = () => page.locator('.playfield canvas').evaluate(node => {
    const canvas = node as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    const pixel = (x: number, y: number) =>
      ctx.getImageData(x * canvas.width / 1280, y * canvas.height / 720, 1, 1).data;
    function timber(x: number, y: number) {
      const [r, g, b, a] = pixel(x, y);
      return a === 255 && r > g && g > b && r - b > 45;
    }
    return {
      fixed: timber(260, 240),
      placed: timber(520, 340),
      bracket: pixel(181, 242)[0] < 150,
      shadow: pixel(292, 278)[0] < 220,
    };
  });
  const expected = { fixed: true, placed: true, bracket: true, shadow: true };
  await expect.poll(artwork).toEqual(expected);
  await button(page, 'Play').tap();
  await expect(button(page, 'Pause')).toBeEnabled();
  await expect.poll(artwork).toEqual(expected);
});

test('Spring Fling shows the last bounce only on the layout that produced it', async ({ page }) => {
  await page.setViewportSize({ width: 384, height: 780 });
  await puzzle(page, /spring fling/i);
  async function place(name: RegExp, x: number, y: number) {
    const tray = (await button(page, name).boundingBox())!;
    const start = { x: tray.x + tray.width / 2, y: tray.y + tray.height / 2 };
    const drop = await boardPoint(page, x, y);
    await swipe(page, start, drop.x - start.x, drop.y - start.y);
  }
  // A level spring sends the ball over the wall but short of the basket.
  await place(/plank, 1 remaining/i, 180, 500);
  await page.getByTitle('Rotate Right (E)').tap();
  await place(/spring, 1 remaining/i, 340, 580);
  await page.getByTitle('Speed: Normal (1x)').tap();
  await page.getByTitle('Speed: Slow-Mo (0.25x)').tap();
  await button(page, 'Play').tap();
  await expect(page.getByRole('alert')).toContainText('Back to Build.', { timeout: 9000 });

  // Look for the red dashes above the wall, clear of the parts and controls.
  const highArc = () => page.locator('.playfield canvas').evaluate((canvas: HTMLCanvasElement) => {
    const scale = canvas.width / 1280;
    const { data } = canvas.getContext('2d')!.getImageData(430 * scale, 200 * scale, 150 * scale, 120 * scale);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] - data[i + 1] > 70) return true;
    }
    return false;
  });
  await expect.poll(highArc).toBe(true);
  const start = await boardPoint(page, 340, 580);
  const end = await boardPoint(page, 380, 620);
  await swipe(page, start, end.x - start.x, end.y - start.y, true);
  await expect.poll(highArc).toBe(true);
  await swipe(page, start, end.x - start.x, end.y - start.y);
  await expect.poll(highArc).toBe(false);
  await button(page, 'Undo').tap();
  await expect.poll(highArc).toBe(true);
  await button(page, 'Redo').tap();
  await expect.poll(highArc).toBe(false);
});

test('tap placement, direct drag and undo solve First Roll with touch alone', async ({ page }) => {
  await puzzle(page, /first roll/i);
  const planks = button(page, /plank, 2 remaining/i);
  const start = await planks.boundingBox();
  const drop = await boardPoint(page, 700, 440);
  const x = start!.x + start!.width / 2, y = start!.y + start!.height / 2;
  await swipe(page, { x, y }, drop.x - x, drop.y - y, true);
  await expect(button(page, 'Undo')).toBeDisabled();
  await planks.tap();
  await expect(planks).toHaveAttribute('aria-pressed', 'true');
  await tapBoard(page, 260, 240); // Already occupied by the fixed ramp.
  await expect(planks).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Undo')).toBeDisabled();
  await tapBoard(page, 520, 340);
  await button(page, 'Rotate Right (E)').tap();
  await button(page, 'Done').tap();
  await expect(button(page, /plank, 1 remaining/i)).toBeVisible();
  await swipe(page, { x, y }, drop.x - x, drop.y - y);
  await button(page, 'Rotate Right (E)').tap();
  await expect(page.locator('.phone-caption')).toContainText('15°');
  await button(page, 'Undo').tap();
  await button(page, 'Redo').tap();
  await button(page, 'Play').tap();
  await expect(page.getByRole('dialog', { name: /level 01 complete/i })).toBeVisible({ timeout: 10000 });
  await button(page, 'Replay').tap();
  await expect(button(page, /plank, 0 remaining/i)).toBeDisabled();
});

test('landscape oak meets the level 60 floor and fills the home indicator inset after rotation', async ({ page }) => {
  await page.setViewportSize({ width: 402, height: 874 });
  await puzzle(page, /the indirect masterpiece/i);
  const session = await page.context().newCDPSession(page);
  await page.setViewportSize({ width: 874, height: 402 });
  await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 62, right: 62, top: 0, bottom: 20 } });
  await button(page, 'Play').tap();
  await expect(button(page, 'Pause')).toBeVisible();
  const pause = (await button(page, 'Pause').boundingBox())!;
  expect(pause.y + pause.height).toBeLessThanOrEqual(402 - 20);
  const frame = page.locator('.workshop-backdrop');
  const wood = (await frame.boundingBox())!;
  expect(wood.y + wood.height).toBe(402);
  const floor = await boardPoint(page, 640, BOARD_HEIGHT - FRAME_THICKNESS);
  // Sample the backdrop between peg columns, just above and below the collision line.
  await expect.poll(() => frame.evaluate((canvas: HTMLCanvasElement, point) => {
    const box = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d')!;
    const x = (point.x - box.left) * canvas.width / box.width;
    return [-3, 3].map(offset => {
      const y = (point.y + offset - box.top) * canvas.height / box.height;
      const [r, , b] = ctx.getImageData(x, y, 1, 1).data;
      return r - b > 35;
    });
  }, floor)).toEqual([false, true]);
  await session.detach();
});

test('phone controls stay outside the pegboard and the board stays fixed through hints, wiring and playback', async ({ page }) => {
  await puzzle(page, /the works/i);
  const session = await page.context().newCDPSession(page);
  const board = page.locator('.playfield');
  for (const [width, height, expectedWidth] of [[568, 320, 440], [640, 270, 459], [667, 375, 539], [844, 390, 640]]) {
    await page.setViewportSize({ width, height });
    const inset = width === 844 ? 44 : 0;
    if (inset) {
      await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: inset, right: inset, top: 0, bottom: 21 } });
    }
    await expect.poll(async () => Math.round((await board.boundingBox())!.width)).toBe(expectedWidth);
    const frame = page.locator('.workshop-backdrop');
    await expect(frame).toBeInViewport({ ratio: 1 });
    const wood = (await frame.boundingBox())!;
    const field = (await board.boundingBox())!;
    expect(wood.x).toBeCloseTo(field.x, 1);
    expect(wood.width).toBeCloseTo(field.width, 1);
    expect(await page.locator('.placement-guides').boundingBox()).toEqual(wood);
    const left = (await page.locator('.phone-left').boundingBox())!;
    const right = (await page.locator('.phone-right').boundingBox())!;
    expect(left.x).toBeGreaterThanOrEqual(inset);
    expect(left.x + left.width).toBeLessThan(wood.x);
    expect(right.x).toBeGreaterThan(wood.x + wood.width);
    expect(right.x + right.width).toBeLessThanOrEqual(width - inset);
    const buttons = page.locator('.phone-left button, .phone-right button');
    await expect.poll(() => buttons.evaluateAll(nodes => nodes.every(node => {
      const r = node.getBoundingClientRect();
      return r.width >= 44 && r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight;
    }))).toBe(true);
  }
  await session.detach();
  const bounds = await board.boundingBox();
  await button(page, 'Goal and hint').tap();
  const dialog = page.getByRole('dialog');
  for (let step = 1; step <= 3; step++) {
    await button(dialog, `Show hint ${step} of 3`).tap();
    await expect(dialog.getByRole('status')).toContainText(`Hint ${step} of 3`);
  }
  await expect(dialog).toContainText('outline');
  await button(dialog, 'Hide puzzle hint').tap();
  await expect(dialog.getByRole('status')).toHaveCount(0);
  await button(page, 'Close').tap();
  await tapBoard(page, 790, 380);
  await expect(page.locator('.phone-link-kind')).toHaveText('signal');
  await expect(page.locator('.phone-targets button, .phone-ring')).toHaveCount(0);
  expect(await board.boundingBox()).toEqual(bounds);
  await tapBoard(page, 690, 205);
  await tapBoard(page, 790, 380);
  await expect(button(page, 'Disconnect Fan')).toBeVisible();
  const ring = await page.locator('.phone-ring').boundingBox();
  // The lower edge of the ring is outside the fan's body.
  await page.touchscreen.tap(ring!.x + ring!.width / 2, ring!.y + ring!.height - 2);
  await tapBoard(page, 790, 380);
  await expect(page.locator('.phone-link-kind')).toHaveText('signal');
  await expect(page.locator('.phone-targets button, .phone-ring')).toHaveCount(0);
  await button(page, 'Cancel').tap();
  await button(page, 'Play').tap();
  await button(page, 'Change speed').tap();
  await button(page, 'Pause').tap();
  await expect(button(page, 'Auto reset on failure')).toContainText(/\d+s/);
  expect(await board.boundingBox()).toEqual(bounds);
  await button(page, 'Reset').tap();
  expect(await board.boundingBox()).toEqual(bounds);
});

test('a phone tray rope supports taps, drags and optional connection hints', async ({ page }) => {
  await puzzle(page, /counterweight/i);
  const rope = button(page, 'Rope, 1 remaining');
  await rope.tap();
  await expect(page.locator('.phone-ring')).toHaveCount(0);
  await tapBoard(page, 500, 560);
  await tapBoard(page, 476, 140);
  await tapBoard(page, 300, 280);
  await expect(button(page, 'Rope, 0 remaining')).toBeDisabled();
  await button(page, 'Undo').tap();
  const tile = (await rope.boundingBox())!;
  const start = { x: tile.x + tile.width / 2, y: tile.y + tile.height / 2 };
  const drop = await boardPoint(page, 500, 560);
  await swipe(page, start, drop.x - start.x, drop.y - start.y);
  await expect(page.locator('.phone-caption')).toContainText('other end');
  await button(page, 'Cancel').tap();
  await expect(rope).toBeEnabled();
  await button(page, 'Workshop menu').tap();
  await button(page, 'Connection hints').tap();
  await button(page, 'Close').tap();
  await rope.tap();
  await expect(page.locator('.phone-ring')).toHaveCount(2);
  await button(page, /Start at Bucket/).tap();
  await tapBoard(page, 476, 140);
  await button(page, /Connect to Trapdoor/).tap();
  await expect(button(page, 'Rope, 0 remaining')).toBeDisabled();
});

test('a power lead uses only gold fittings and frees a tray slot for the next part', async ({ page }) => {
  await puzzle(page, /sun mill/i);
  const tray = page.getByRole('group', { name: 'Parts', exact: true });
  const conveyor = button(tray, 'Conveyor, 1 remaining');
  await expect(tray.getByRole('button').first()).toHaveAccessibleName('Mirror, 2 remaining');
  await expect(conveyor).toHaveCount(0);
  await expect(button(page, 'Belt, 1 remaining')).toBeEnabled();
  await button(page, 'Workshop menu').tap();
  await button(page, 'Connection hints').tap();
  await button(page, 'Close').tap();
  await button(page, 'Power Lead, 1 remaining').tap();
  await expect(page.locator('.phone-ring[data-link-type=power]')).toHaveCount(2);
  await button(page, /Start at Fan/).tap();
  await button(page, 'Connect to Solar Panel').tap();
  await expect(conveyor).toBeEnabled();
  await button(tray, 'All parts').tap();
  await expect(button(page.getByRole('dialog'), 'Power Lead 0')).toBeDisabled();
  await button(page, 'Close').tap();
  await tapBoard(page, 640, 400);
  await button(page, 'Disconnect Fan').tap();
  await expect(button(page, 'Power Lead, 1 remaining')).toBeEnabled();
  await expect(conveyor).toHaveCount(0);
});

test('the phone menu enables connection rings and matching part buttons', async ({ page }) => {
  await puzzle(page, /sun mill/i);
  await button(page, 'Workshop menu').tap();
  const hints = button(page, 'Connection hints');
  await expect(hints).toHaveAttribute('aria-pressed', 'false');
  await hints.tap();
  await button(page, 'Close').tap();
  await tapBoard(page, 640, 400);
  await expect(page.locator('.phone-ring')).toHaveCount(1);
  await button(page, 'Connect to Fan').tap();
  await tapBoard(page, 640, 400);
  await expect(button(page, 'Disconnect Fan')).toBeVisible();
});

test('Sun Mill lets players wire the fan without revealing the power target', async ({ page }) => {
  await puzzle(page, /sun mill/i);
  await tapBoard(page, 174, 224); // No loose plug on the already lit laser.
  await expect(page.locator('.phone-link-kind')).toHaveCount(0);
  await tapBoard(page, 640, 400);
  await expect(page.locator('.phone-link-kind')).toHaveText('power');
  await expect(page.locator('.phone-targets button, .phone-ring')).toHaveCount(0);
  await tapBoard(page, 813, 252);
  await tapBoard(page, 640, 400);
  await expect(button(page, 'Disconnect Fan')).toBeVisible();
});

test('a loose power plug supports touch drags without revealing the target', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Sandbox Mode').tap();
  await button(page, 'Demos').tap();
  await button(page, 'Night light').tap();
  await tapBoard(page, 328, 576);
  await expect(page.locator('.phone-link-kind')).toHaveText('power from');
  await button(page, 'Disconnect Solar Panel').tap();
  await tapBoard(page, 526, 242);
  const ring = page.locator('.phone-ring[data-link-type=power]');
  await expect(page.locator('.phone-link-kind')).toHaveText('power');
  await expect(ring).toHaveCount(0);
  const plug = await boardPoint(page, 361, 612);
  await button(page, 'Cancel').tap();
  const outlet = await boardPoint(page, 526, 242);
  await swipe(page, plug, outlet.x - plug.x, outlet.y - plug.y, true);
  await expect(ring).toHaveCount(0);
  await tapBoard(page, 361, 612);
  await expect(page.locator('.phone-link-kind')).toHaveText('power');
  await expect(page.locator('.phone-targets button')).toHaveCount(0);
  await button(page, 'Cancel').tap();
  await swipe(page, plug, outlet.x - plug.x, outlet.y - plug.y);
  await tapBoard(page, 526, 242);
  await expect(button(page, 'Disconnect Motor')).toBeVisible();
});

test('all twelve finale items are reachable, and rotation preserves placement and length', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 270 });
  await puzzle(page, /the indirect masterpiece/i);
  const all = button(page, 'All parts');
  await all.tap();
  const picker = page.getByRole('dialog');
  await expect(picker.locator('.phone-grid button')).toHaveCount(12);
  for (const name of ['Rope', 'Belt 2', 'Wire', 'Power Lead']) {
    await expect(button(picker, name)).toBeInViewport({ ratio: 1 });
  }
  expect(await picker.evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
  await button(picker, 'Magnifying Glass').tap();
  await expect(picker).toHaveCount(0);
  await expect(button(page, /magnifying glass, 1 remaining/i)).toHaveAttribute('aria-pressed', 'true');
  await all.tap();
  await button(picker, 'Plank').tap();
  await tapBoard(page, 380, 200);
  await button(page, 'Adjust length').tap();
  await button(page, 'Lengthen plank').tap();
  await expect(page.getByRole('slider', { name: 'Plank length' })).toHaveValue('140');
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(page.locator('.phone-left')).toHaveCount(0);
  await expect(page.getByRole('slider', { name: 'Plank length' })).toHaveValue('140');
  await page.setViewportSize({ width: 640, height: 270 });
  await button(page, 'Undo').tap();
  await button(page, 'Workshop menu').tap();
  await button(page.getByRole('dialog'), 'Redo').tap();
  await button(page, 'Adjust length').tap();
  await expect(page.getByRole('slider', { name: 'Plank length' })).toHaveValue('140');
});

test('zoom, pan, edit and fit preserve the sandbox and recent parts', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Sandbox Mode').tap();
  await button(page, 'All parts').tap();
  const picker = page.getByRole('dialog');
  const category = picker.getByLabel('Part category');
  expect((await category.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await category.selectOption('movers');
  await button(picker, 'Rubber Ball').tap();
  await tapBoard(page, 660, 360);
  const canvas = page.locator('.playfield canvas');
  const fit = await canvas.boundingBox();
  await button(page, 'Zoom').tap();
  await expect(canvas).toHaveAttribute('data-zoomed', 'true');
  const before = await canvas.boundingBox();
  expect(before!.width).toBeCloseTo(fit!.width * 2, 1);
  await swipe(page, await boardPoint(page, 540, 240), 75, 35);
  await expect.poll(async () => (await canvas.boundingBox())!.x).toBeGreaterThan(before!.x + 60);
  await swipe(page, await boardPoint(page, 660, 360), -50, 0);
  await button(page, 'Fit').tap();
  await expect(canvas).toHaveAttribute('data-zoomed', 'false');
  await button(page, 'Done').tap();
  await expect(button(page, 'Rubber Ball')).toBeVisible();
  await tapBoard(page, 600, 360);
  await expect(button(page, 'Lock piece')).toHaveText('');
  await button(page, 'Lock piece').tap();
  await expect(button(page, 'Unlock piece')).toBeVisible();
  await button(page, 'Zoom').tap();
  await button(page, 'Play').tap();
  await expect(canvas).toHaveAttribute('data-zoomed', 'false');
  expect(await canvas.boundingBox()).toEqual(fit);
  await tapBoard(page, 820, 320);
  await expect(button(page, 'Play')).toBeVisible();
  await button(page, 'Zoom').tap();
  await button(page, 'Workshop menu').tap();
  await button(page, 'Clear board').tap();
  await expect(canvas).toHaveAttribute('data-zoomed', 'false');
  await button(page, 'Undo').tap();
  await tapBoard(page, 600, 360);
  await expect(button(page, 'Unlock piece')).toHaveText('');
  await button(page, 'Unlock piece').tap();
  await expect(button(page, 'Remove part (Delete)')).toBeVisible();
});

test('the phone flag restores the goal after the caption times out', async ({ page }) => {
  await page.clock.install();
  await puzzle(page, /first roll/i);
  const goal = 'Get the steel ball into the basket.';
  await expect(page.locator('.phone-caption')).toContainText(goal);
  await page.clock.fastForward(4100);
  await expect(page.locator('.phone-caption')).not.toContainText(goal);
  await button(page, 'Goal and hint').tap();
  await expect(page.getByRole('dialog')).toContainText(goal);
});

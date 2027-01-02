import { expect, test, type Page } from '@playwright/test';

async function openPuzzle(page: Page, name: RegExp) {
  await page.goto('/');
  const tile = page.locator('.level-tiles').getByRole('button', { name });
  if (await tile.isDisabled()) await page.keyboard.type('iddqd');
  await tile.click();
  await expect(page.locator('.playfield > canvas')).toBeVisible();
}

async function boardPoint(page: Page, x: number, y: number) {
  const bounds = await page.locator('.playfield > canvas').boundingBox();
  if (!bounds) throw new Error('The board canvas is unavailable');
  return { x: bounds.x + x / 1280 * bounds.width, y: bounds.y + y / 720 * bounds.height };
}

async function dropPart(page: Page, name: RegExp, x: number, y: number) {
  const part = page.locator('.parts-tray').getByRole('button', { name });
  await expect(part).toBeVisible();
  const bounds = await part.boundingBox();
  if (!bounds) throw new Error('The tray part is unavailable');
  const drop = await boardPoint(page, x, y);
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(drop.x, drop.y, { steps: 10 });
  await page.mouse.up();
}

async function playToWin(page: Page, level: string) {
  await page.getByTitle('Run contraption (Space)').click();
  await expect(page.getByRole('dialog', { name: new RegExp(`Level ${level} complete`, 'i') })).toBeVisible({ timeout: 10000 });
}

test('only winning the first puzzle opens the second and reveals its reusable code', async ({ page }) => {
  await page.goto('/');
  const tiles = page.locator('.level-tiles');
  const first = tiles.getByRole('button', { name: /first roll/i });
  const second = tiles.getByRole('button', { name: /domino effect/i });
  await expect(tiles.locator('button:disabled .level-lock')).toHaveCount(59);
  await expect(first).toBeEnabled();
  await expect(first).toContainText('Code RIVET');
  await expect(second).toBeDisabled();
  await expect(second).toHaveAccessibleName(/locked/i);
  await expect(second).not.toContainText('BRASS');
  await first.click();
  await expect(page.locator('.level-caption')).toContainText('Code RIVET');
  await page.getByTitle('Back to Workshop Menu').click();
  await expect(second).toBeDisabled();
  await first.click();
  await dropPart(page, /plank, 2 remaining/i, 520, 340);
  await page.keyboard.press('e');
  await dropPart(page, /plank, 1 remaining/i, 700, 440);
  await page.keyboard.press('e');
  await playToWin(page, '01');
  await expect(page.getByRole('dialog')).toContainText('Level 02 code BRASS');
  await page.getByRole('button', { name: 'Next Level' }).click();
  await expect(page.locator('.level-caption')).toContainText('Code BRASS');
  await page.reload();
  await expect(first).toBeEnabled();
  await expect(second).toBeEnabled();
  await expect(second).toHaveAttribute('aria-current', 'step');
  await expect(tiles.locator('button:disabled')).toHaveCount(58);
  await expect(page.locator('.campaign-progress')).toContainText('1 / 55');
});

test('a level code opens only its puzzle, and typing iddqd enables the full picker without wins', async ({ page }) => {
  await page.goto('/');
  const tiles = page.locator('.level-tiles');
  await page.getByRole('button', { name: 'Enter level code' }).click();
  const code = page.getByRole('textbox', { name: 'Level code' });
  await expect(code).toBeFocused();
  await code.fill('WRONG');
  await code.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Unknown code');
  await expect(tiles.locator('button:disabled')).toHaveCount(59);
  await code.fill(' lathe ');
  await page.getByRole('button', { name: 'Unlock' }).click();
  await expect(page.locator('.level-caption')).toContainText('LEVEL 07 · UP & AWAY');
  await expect(page.locator('.level-caption')).toContainText('Code LATHE');
  await page.reload();
  await expect(tiles.locator('button:enabled')).toHaveCount(2);
  await expect(tiles.getByRole('button', { name: /up & away/i })).toBeEnabled();
  await expect(tiles.getByRole('button', { name: /magnetic shift/i })).toBeDisabled();
  await page.keyboard.type('iDdQd');
  await expect(page.getByRole('status')).toContainText('All levels unlocked');
  await expect(tiles.locator('button:enabled')).toHaveCount(60);
  await page.reload();
  await expect(tiles.locator('.level-lock, .level-complete, .level-best')).toHaveCount(0);
  await expect(page.locator('.campaign-progress')).toContainText('0 / 55');
  await tiles.getByRole('button', { name: /the indirect masterpiece/i }).click();
  await expect(page.locator('.level-caption')).toContainText('Code CHAIN');
  for (const [width, height] of [[1440, 900], [1101, 561]]) {
    await page.setViewportSize({ width, height });
    const tools = (await page.locator('.utility-panel').boundingBox())!;
    const transport = (await page.locator('.transport-panel').boundingBox())!;
    expect(tools.x + tools.width).toBeLessThan(transport.x);
  }
});

test('three quick title clicks open the debug menu and cancelling the reset keeps the save', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const title = page.getByRole('heading', { name: 'The Indirect Method' });
  const debug = page.getByRole('dialog', { name: 'Debug menu' });
  await title.dblclick();
  await expect(debug).toBeHidden();
  await page.clock.fastForward(1100);
  await title.click();
  await expect(debug).toBeHidden();
  await title.dblclick();
  await expect(debug).toBeVisible();
  await page.keyboard.type('iddqd');
  await page.keyboard.press('Escape');
  await expect(page.locator('.level-lock')).toHaveCount(59);

  await page.keyboard.type('iddqd');
  await title.click({ clickCount: 3 });
  await expect(debug).toContainText('60 unlocked');
  await debug.getByRole('button', { name: 'Reset game state' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await debug.getByRole('button', { name: 'Close' }).click();
  await page.reload();
  await expect(page.locator('.level-tiles button:enabled')).toHaveCount(60);
});

test('confirming a debug reset returns to level 1 and clears both saved and in-memory progress', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('tim_completed_levels_v1', '[1,16]');
    localStorage.setItem('tim_puzzle_records_v1', '{"1":{"parts":2,"seconds":4}}');
    localStorage.setItem('tim_build_1', 'draft');
    localStorage.setItem('tim_build_sandbox', 'draft');
    localStorage.setItem('tim_puzzle_creator', 'draft');
    localStorage.setItem('tim_build_shared_example', 'draft');
    localStorage.setItem('tim_volume_music', '0');
    localStorage.setItem('unrelated', 'keep');
  });
  await page.reload();
  await page.keyboard.type('iddqd');
  await page.getByRole('button', { name: /the indirect masterpiece/i }).click();
  await page.getByTitle('Back to Workshop Menu').click();
  await expect(page.getByRole('button', { name: '46–60' })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('heading', { name: 'The Indirect Method' }).click({ clickCount: 3 });
  const debug = page.getByRole('dialog', { name: 'Debug menu' });
  await expect(debug).toContainText('2 solved');
  await debug.getByRole('button', { name: 'Reset game state' }).click();
  const confirmation = page.getByRole('dialog', { name: 'Reset game state?' });
  await expect(confirmation).toContainText('Sandbox');
  await expect(confirmation.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await confirmation.getByRole('button', { name: 'Reset game' }).click();
  await expect(page.getByRole('status')).toHaveText('Game state reset');
  await expect(page.getByRole('button', { name: '01–15' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.level-tiles button:enabled')).toHaveCount(1);
  await expect(page.locator('.level-tiles button:enabled')).toContainText('FIRST ROLL');
  await expect(page.locator('.level-complete, .level-best')).toHaveCount(0);
  await expect(page.locator('.campaign-progress')).toContainText('0 / 55');
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({ tim_volume_music: '0', unrelated: 'keep' });

  await page.getByRole('button', { name: 'Enter level code' }).click();
  await page.getByRole('textbox').fill('LATHE');
  await page.getByRole('button', { name: 'Unlock' }).click();
  await page.getByTitle('Back to Workshop Menu').click();
  await expect(page.locator('.level-tiles button:enabled')).toHaveCount(2);
  await page.reload();
  await expect(page.locator('.level-tiles button:enabled')).toHaveCount(2);
});

test('a debug reset warns when the browser blocks storage and still resets the current session', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Storage blocked', 'SecurityError'); },
  }));
  await page.goto('/');
  const title = page.getByRole('button', { name: 'The Indirect Method' });
  await expect(title).toBeVisible();
  await page.keyboard.type('iddqd');
  await expect(page.locator('.level-tiles button:enabled')).toHaveCount(60);
  await title.click({ clickCount: 3 });
  await page.getByRole('button', { name: 'Reset game state' }).click();
  await page.getByRole('button', { name: 'Reset game', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('this tab only');
  await page.keyboard.press('Escape');
  await expect(page.locator('.level-lock')).toHaveCount(59);
});

test('puzzle tiles fit the illustration, number, best score and current code', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tim_puzzle_records_v1', '{"1":{"parts":2,"seconds":13.5}}');
  });
  await page.goto('/');
  const tile = page.locator('.level-tiles').getByRole('button', { name: /first roll, completed, best 2 parts · 13\.5s/i });
  await expect(tile).toBeVisible();
  for (const [width, height] of [[1344, 756], [1024, 768], [320, 568], [568, 320]]) {
    await page.setViewportSize({ width, height });
    const box = (await tile.boundingBox())!;
    const art = (await tile.locator('.level-icon > *').boundingBox())!;
    const number = (await tile.locator('.level-number').boundingBox())!;
    const score = (await tile.locator('.level-best').boundingBox())!;
    expect(art.height).toBeGreaterThan(20);
    expect(art.y + art.height).toBeLessThanOrEqual(number.y);
    expect(number.y + number.height).toBeLessThanOrEqual(score.y);
    expect(score.x).toBeGreaterThan(box.x);
    expect(score.x + score.width).toBeLessThan(box.x + box.width);
    expect(score.y + score.height).toBeLessThan(box.y + box.height);
    const current = page.locator('.level-tiles button[aria-current="step"]');
    const bounds = (await current.boundingBox())!;
    const code = (await current.locator('.level-code').boundingBox())!;
    expect(code.x).toBeGreaterThan(bounds.x);
    expect(code.x + code.width).toBeLessThan(bounds.x + bounds.width);
    expect(code.y + code.height).toBeLessThan(bounds.y + bounds.height);
  }
});

test('drag, rotate, undo and replay a solved puzzle', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('tim_completed_levels_v1')) {
      localStorage.setItem('tim_completed_levels_v1', '[2]');
      localStorage.setItem('tim_puzzle_records_v1', '{"1":{"parts":3,"seconds":0.1}}');
    }
  });
  await openPuzzle(page, /first roll/i);
  await dropPart(page, /plank, 2 remaining/i, 500, 340);
  await expect(page.getByRole('button', { name: /plank, 1 remaining/i })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: /plank, 2 remaining/i })).toBeVisible();
  await page.getByRole('button', { name: 'Redo' }).click();
  await expect(page.getByRole('button', { name: /plank, 1 remaining/i })).toBeVisible();
  const firstPlank = await boardPoint(page, 500, 340);
  await page.mouse.click(firstPlank.x, firstPlank.y);
  const actions = page.locator('.part-actions');
  const menuCenter = async () => {
    const box = (await actions.boundingBox())!;
    return box.x + box.width / 2;
  };
  const shifted = await boardPoint(page, 520, 340);
  await expect.poll(menuCenter).toBeCloseTo(firstPlank.x, 0);
  await page.keyboard.press('ArrowRight');
  await expect.poll(menuCenter).toBeCloseTo(shifted.x, 0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(menuCenter).toBeCloseTo(firstPlank.x, 0);
  await page.getByRole('button', { name: 'Redo' }).click();
  await expect.poll(menuCenter).toBeCloseTo(shifted.x, 0);

  const pivot = await boardPoint(page, 520 + 122, 340);
  const angle = Math.PI / 12;
  const finish = await boardPoint(page, 520 + 122 * Math.cos(angle), 340 + 122 * Math.sin(angle));
  await page.mouse.move(pivot.x, pivot.y);
  await page.mouse.down();
  await page.mouse.move(finish.x, finish.y, { steps: 5 });
  await page.mouse.up();

  await dropPart(page, /plank, 1 remaining/i, 700, 440);
  await page.getByTitle('Rotate Right (E)').click();
  await playToWin(page, '01');
  await expect(page.getByText('New best · Fewest parts', { exact: true })).toBeVisible();
  const dialog = page.getByRole('dialog');
  // The entrance animation briefly carries the panel above its final position.
  await expect(dialog).toHaveCSS('transform', 'none');
  const frame = (await page.locator('.workshop-backdrop').boundingBox())!;
  const panel = (await dialog.boundingBox())!;
  expect(panel.x + panel.width / 2).toBeCloseTo(frame.x + frame.width / 2, 1);
  expect(panel.y + panel.height / 2).toBeCloseTo(frame.y + frame.height / 2, 1);
  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: /plank, 0 remaining/i })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /first roll, completed, best 2 parts · 0\.1s/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /domino effect, completed/i })).toBeVisible();
});

test('tray belts and wires use separate fittings on the same motor and restore independently', async ({ page }) => {
  await openPuzzle(page, /chain reaction/i);
  const tap = async (x: number, y: number) => {
    const point = await boardPoint(page, x, y);
    await page.mouse.click(point.x, point.y);
  };
  const item = (name: string, count: number) => page.getByRole('button', { name: `${name}, ${count} remaining` });
  await item('Belt', 1).click();
  await tap(880, 480);
  await expect(page.locator('[data-kind=connection]')).toContainText('other hub');
  await tap(1040, 270);
  await expect(item('Belt', 0)).toBeDisabled();
  await dropPart(page, /^wire, 1 remaining/i, 1040, 270);
  await expect(page.locator('[data-kind=connection]')).toContainText('teal sender pin');
  await tap(740, 390);
  await expect(item('Wire', 0)).toBeDisabled();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(item('Wire', 1)).toBeEnabled();
  await expect(item('Belt', 0)).toBeDisabled();
  await page.getByRole('button', { name: 'Redo' }).click();
  await openPuzzle(page, /chain reaction/i);
  await expect(item('Belt', 0)).toBeDisabled();
  await expect(item('Wire', 0)).toBeDisabled();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tim_build_7')!))).toMatchObject({
    parts: [], links: [
      { type: 'belt', fromId: 'chain-reaction-motor', toId: 'chain-reaction-conv' },
      { type: 'wire', fromId: 'chain-reaction-switch', toId: 'chain-reaction-motor' },
    ],
  });
});

test('Sandbox Drive supplies reusable belts, wires and power leads', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /sandbox/i }).click();
  await page.getByTitle('Forces', { exact: true }).click();
  await dropPart(page, /^trip switch$/i, 220, 180);
  await page.getByTitle('Drive', { exact: true }).click();
  await dropPart(page, /^generator$/i, 220, 420);
  await dropPart(page, /^motor$/i, 600, 400);
  await dropPart(page, /^conveyor$/i, 960, 340);
  for (const [name, x, y] of [['Belt', 960, 340], ['Power Lead', 220, 420], ['Wire', 220, 180]] as const) {
    const tile = page.locator('.tray-grid').getByRole('button', { name, exact: true });
    await tile.click();
    const motor = await boardPoint(page, 600, 400);
    await page.mouse.click(motor.x, motor.y);
    const other = await boardPoint(page, x, y);
    await page.mouse.click(other.x, other.y);
    await expect(tile).toBeEnabled();
  }
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tim_build_sandbox')!).links)).toMatchObject([
    { type: 'belt' }, { type: 'power' }, { type: 'wire' },
  ]);
});

test('a tray rope follows the pulley and returns on undo or disconnect', async ({ page }) => {
  await openPuzzle(page, /counterweight/i);
  const rope = page.getByRole('button', { name: 'Rope, 1 remaining' });
  const empty = page.getByRole('button', { name: 'Rope, 0 remaining' });
  const tap = async (x: number, y: number) => {
    const point = await boardPoint(page, x, y);
    await page.mouse.click(point.x, point.y);
  };
  await rope.click();
  await expect(page.locator('[data-kind=connection]')).toContainText('first end');
  await tap(500, 560);
  await tap(476, 140);
  await page.keyboard.press('Escape');
  await expect(rope).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  await dropPart(page, /rope, 1 remaining/i, 500, 560);
  await expect(page.locator('[data-kind=connection]')).toContainText('other end');
  await tap(476, 140);
  await tap(300, 280);
  await expect(empty).toBeDisabled();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tim_build_10')!))).toMatchObject({
    parts: [], links: [{ type: 'rope', viaIds: ['counterweight-pulley'] }],
  });
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(rope).toBeEnabled();
  await page.getByRole('button', { name: 'Redo' }).click();
  await openPuzzle(page, /counterweight/i);
  await expect(empty).toBeDisabled();
  await tap(500, 560);
  await page.getByRole('button', { name: 'Disconnect', exact: true }).click();
  await expect(rope).toBeEnabled();
  await page.getByRole('button', { name: 'Undo' }).click();
  await dropPart(page, /plank, 2 remaining/i, 780, 320);
  await page.keyboard.press('q');
  await dropPart(page, /plank, 1 remaining/i, 260, 460);
  await page.keyboard.press('q');
  await playToWin(page, '10');
});

test('sandbox rope needs two attachments and can start on a movable part', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /sandbox/i }).click();
  await page.getByTitle('Ropes', { exact: true }).click();
  const rope = page.getByRole('button', { name: 'Rope', exact: true });
  await rope.click();
  await expect(page.locator('[data-kind=toast]')).toContainText('free rope attachments');
  await dropPart(page, /^eye hook$/i, 340, 140);
  await dropPart(page, /^bucket$/i, 480, 420);
  await rope.click();
  for (const [x, y] of [[480, 420], [340, 140]]) {
    const point = await boardPoint(page, x, y);
    await page.mouse.click(point.x, point.y);
  }
  await expect(rope).toBeEnabled();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tim_build_sandbox')!))).toMatchObject({
    parts: [{ type: 'eye_hook' }, { type: 'bucket' }], links: [{ type: 'rope' }],
  });
});

test('connection hints start off, update an active rope and persist across puzzles', async ({ page }) => {
  await openPuzzle(page, /light touch/i);
  await dropPart(page, /balloon, 1 remaining/i, 280, 160);
  await page.getByTitle('Connect rope').click();
  const draft = page.locator('[data-kind=connection]');
  await expect(draft).toHaveText('Tap empty space to cancel.');
  const view = page.getByRole('button', { name: 'View options' });
  const hints = page.getByRole('button', { name: 'Connection hints' });
  await view.click();
  await expect(hints).toHaveAttribute('aria-pressed', 'false');
  await hints.click();
  await expect(draft).toContainText('teal ring');

  await openPuzzle(page, /belt drive/i);
  await dropPart(page, /motor, 1 remaining/i, 420, 500);
  await page.getByTitle('Connect belt').click();
  await expect(draft).toContainText('highlighted part');
  await view.click();
  await expect(hints).toHaveAttribute('aria-pressed', 'true');
  await hints.click();
  await expect(draft).toHaveText('Tap empty space to cancel.');
});

test('restores a placed motor and its belt after leaving the puzzle and reloading', async ({ page }) => {
  await openPuzzle(page, /belt drive/i);
  await dropPart(page, /motor, 1 remaining/i, 420, 500);
  await page.getByTitle('Connect belt').click();
  await expect(page.locator('[data-kind=connection]')).toHaveText('Tap empty space to cancel.');
  const conveyor = await boardPoint(page, 540, 360);
  await page.mouse.click(conveyor.x, conveyor.y);
  await expect(page.locator('[data-kind=connection]')).toHaveCount(0);
  await expect(page.getByTitle('Disconnect belt')).toBeVisible();

  await page.getByTitle('Back to Workshop Menu').click();
  await page.locator('.level-tiles').getByRole('button', { name: /belt drive/i }).click();
  await expect(page.getByRole('button', { name: /motor, 0 remaining/i })).toBeVisible();
  await page.reload();
  await page.locator('.level-tiles').getByRole('button', { name: /belt drive/i }).click();
  await expect(page.getByRole('button', { name: /motor, 0 remaining/i })).toBeVisible();
  const motor = await boardPoint(page, 420, 500);
  await page.mouse.click(motor.x, motor.y);
  await expect(page.getByTitle('Disconnect belt')).toBeVisible();

  await page.getByRole('button', { name: 'Clear board' }).click();
  await expect(page.getByRole('button', { name: /motor, 1 remaining/i })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: /motor, 0 remaining/i })).toBeVisible();

  await dropPart(page, /plank, 1 remaining/i, 780, 400);
  await page.keyboard.press('e');
  await playToWin(page, '06');
});

test('restores and clears the sandbox draft', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /sandbox/i }).click();
  const examples = page.getByRole('region', { name: 'Example machines' });
  await examples.getByRole('button', { name: /chain reaction/i }).click();
  await expect(examples).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: /sandbox/i }).click();
  const clear = page.getByRole('button', { name: 'Clear board' });
  await expect(clear).toBeEnabled();
  await expect(examples).toHaveCount(0);
  await clear.click();
  await expect(examples).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /sandbox/i }).click();
  await expect(examples).toBeVisible();
  await expect(clear).toBeDisabled();
});

test('Laser Gate leaves the running laser alone and offers just the fan signal', async ({ page }) => {
  await openPuzzle(page, /laser gate/i);
  const board = page.locator('.playfield > canvas');
  for (const [x, y] of [[234, 244], [170, 200], [200, 200]]) {
    const point = await boardPoint(page, x, y);
    await page.mouse.move(point.x, point.y);
    await expect(board).toHaveCSS('cursor', 'default');
    await page.mouse.click(point.x, point.y);
    await expect(page.locator('[data-kind=connection], [data-kind=power], [data-kind=toast]')).toHaveCount(0);
  }
  await dropPart(page, /fan, 1 remaining/i, 320, 520);
  await expect(page.getByTitle('Connect signal')).toBeVisible();
  await expect(page.locator('[data-kind=power]')).toHaveCount(0);
  await page.getByTitle('Connect signal').click();
  const pin = await boardPoint(page, 498, 360);
  await page.mouse.click(pin.x, pin.y);
  await expect(page.getByTitle('Disconnect signal')).toBeVisible();
  await expect(page.locator('[data-kind=wire]')).toContainText('Off until signalled');
});

test('the padlock in the selected piece menu protects sandbox edits and supports undo and redo', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sandbox Mode' }).click();
  await expect(page.locator('.parts-tray').getByRole('switch')).toHaveCount(0);
  const menu = page.locator('.part-actions');
  const lock = menu.getByRole('button', { name: 'Lock piece', exact: true });
  const unlock = menu.getByRole('button', { name: 'Unlock piece', exact: true });
  await expect(lock).toHaveCount(0);
  await dropPart(page, /^plank$/i, 160, 300);
  await page.keyboard.press('Escape');
  const point = await boardPoint(page, 160, 300);
  await page.mouse.click(point.x, point.y);
  await expect(lock).toHaveText('');
  await expect(lock.locator('svg')).toBeVisible();
  const length = page.getByRole('slider', { name: 'Plank length' });
  await expect(length).toBeVisible();
  await lock.press('Space');
  await expect(unlock).toHaveText('');
  await expect(unlock.locator('svg')).toBeVisible();
  await expect(length).toHaveCount(0);
  await expect(page.getByTitle('Remove part (Delete)')).toHaveCount(0);
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('tim_build_sandbox')!).parts);
  const before = await saved();
  expect(before).toMatchObject([{ locked: true }]);
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x + 120, point.y + 120, { steps: 6 });
  await page.mouse.up();
  for (const key of ['ArrowRight', 'q', 'Delete']) await page.keyboard.press(key);
  expect(await saved()).toEqual(before);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(lock).toBeVisible();
  await expect(length).toBeVisible();
  await page.getByRole('button', { name: 'Redo' }).click();
  await unlock.click();
  await page.keyboard.press('Delete');
  await expect(page.getByRole('region', { name: 'Example machines' })).toBeVisible();
});

test('the padlock and length slider fit beside a connected conveyor’s tools', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sandbox Mode' }).click();
  await page.getByRole('button', { name: 'Wind power' }).click();
  const conveyor = await boardPoint(page, 500, 420);
  await page.mouse.click(conveyor.x, conveyor.y);
  const menu = page.locator('.part-actions');
  const lock = menu.getByRole('button', { name: 'Lock piece', exact: true });
  const length = menu.getByRole('slider', { name: 'Conveyor length' });
  for (const [width, height] of [[1440, 900], [1024, 690], [720, 555], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await expect(lock).toBeInViewport({ ratio: 1 });
    expect((await length.boundingBox())!.width).toBeGreaterThan(50);
    if (width <= 390) {
      const tools = (await menu.boundingBox())!;
      const tray = (await page.locator('.parts-tray').boundingBox())!;
      expect(tools.y + tools.height).toBeLessThanOrEqual(tray.y);
    }
  }
  await lock.click();
  await expect(length).toHaveCount(0);
  await expect(menu.getByTitle('Disconnect belt')).toBeVisible();
});

test('power and signal fittings work from either end without disturbing the motor belt', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /sandbox/i }).click();
  await page.getByTitle('Drive', { exact: true }).click();
  await dropPart(page, /^generator$/i, 220, 420);
  await dropPart(page, /^motor$/i, 600, 400);
  await dropPart(page, /^conveyor$/i, 960, 340);
  await page.getByTitle('Connect belt').click();
  const tap = async (x: number, y: number) => {
    const p = await boardPoint(page, x, y);
    await page.mouse.click(p.x, p.y);
  };
  await tap(600, 400);
  await page.getByTitle('Forces', { exact: true }).click();
  await dropPart(page, /^trip switch$/i, 300, 180);
  await page.keyboard.press('Escape');
  const links = () => page.evaluate(() => JSON.parse(localStorage.getItem('tim_build_sandbox')!).links
    .map((l: { type: string }) => l.type));
  const draft = page.locator('[data-kind=connection]');
  await tap(247, 447);
  await expect(draft).toHaveText('Tap empty space to cancel.');
  await tap(571, 376); // Precise hit on the wrong input of the right machine.
  await expect.poll(links).toEqual(['belt']);
  await expect(draft).toHaveCount(0);

  const plug = await boardPoint(page, 661, 452);
  const outlet = await boardPoint(page, 247, 447);
  await page.mouse.move(plug.x, plug.y);
  await page.mouse.down();
  await expect(draft).toHaveText('Tap empty space to cancel.');
  await page.mouse.move(outlet.x, outlet.y, { steps: 8 });
  await page.mouse.up();
  await expect.poll(links).toEqual(['belt', 'power']);
  await tap(600, 400);
  await expect(page.locator('[data-kind=power]')).toContainText('Power from the generator');
  await tap(571, 376);
  await expect(draft).toHaveText('Tap empty space to cancel.');
  await tap(345, 186);
  await expect.poll(links).toEqual(['belt', 'power', 'wire']);
  await tap(345, 186);
  await expect(draft).toContainText('minus');
  await tap(571, 376);
  await expect.poll(links).toEqual(['belt', 'power']);
  await page.getByRole('button', { name: 'Undo' }).click();
  await tap(247, 447);
  await tap(628, 416); // Connected leads end at the housing.
  await expect.poll(links).toEqual(['belt', 'wire']);
  await tap(661, 452);
  await expect(draft).toHaveText('Tap empty space to cancel.');
  await page.keyboard.press('Escape');
  await tap(600, 400);
  await expect(page.locator('[data-kind=power]')).toContainText('Built-in power');
  await expect(page.getByTitle('Connect signal')).toBeVisible();
  await expect(page.getByTitle('Connect power')).toBeVisible();
  await expect(page.getByTitle('Connect belt')).toBeVisible();
});

test('resizes a bonus-challenge plank and undoes the length edit', async ({ page }) => {
  await openPuzzle(page, /split-second exchange/i);
  await dropPart(page, /plank, 2 remaining/i, 300, 540);
  const length = page.getByRole('slider', { name: 'Plank length' });
  await expect(length).toHaveValue('120');
  await length.press('ArrowRight');
  await expect(length).toHaveValue('140');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(length).toHaveValue('120');
});

test('desktop frames include the controls and tray, keep the floor aligned and switch back on compact tablets', async ({ page }) => {
  await openPuzzle(page, /split-second exchange/i);
  for (const mode of ['puzzle', 'sandbox']) {
    if (mode === 'sandbox') {
      await page.goto('/');
      await page.getByRole('button', { name: /sandbox/i }).click();
    }
    const board = page.locator('.playfield > canvas');
    const tray = page.locator('.parts-tray');
    const frame = page.locator('.workshop-backdrop');
    for (const [width, height] of [[1440, 900], [1920, 720], [1101, 561], [1024, 700], [1280, 720]]) {
      await page.setViewportSize({ width, height });
      await expect(board).toBeInViewport({ ratio: 1 });
      await expect(tray).toBeInViewport({ ratio: 1 });
      const bounds = (await board.boundingBox())!;
      expect(bounds.width / bounds.height).toBeCloseTo(16 / 9, 2);
      const tools = (await tray.boundingBox())!;
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(tools.x + 0.1);
      if (width === 1024) {
        await expect(frame).toBeHidden();
      } else {
        await expect(frame).toBeInViewport({ ratio: 1 });
        const wood = (await frame.boundingBox())!;
        expect(wood.x).toBeCloseTo(bounds.x, 1);
        expect(wood.width / wood.height).toBeCloseTo(16 / 9, 2);
        expect(wood.width).toBeCloseTo(Math.min(width, height * 16 / 9), 1);
        expect(wood.y + wood.height).toBeCloseTo(bounds.y + bounds.height, 1);
        expect(wood.y).toBeLessThan(bounds.y);
        const transport = (await page.locator('.transport-panel').boundingBox())!;
        expect(transport.x + transport.width / 2).toBeCloseTo(wood.x + wood.width / 2, 1);
        expect(transport.y).toBeGreaterThan(wood.y);
        if (mode === 'sandbox') expect(transport.y + transport.height).toBeLessThan(bounds.y);
        expect(tools.y + tools.height / 2).toBeCloseTo(wood.y + wood.height / 2, 1);
        expect(wood.x + wood.width).toBeGreaterThan(tools.x + tools.width);
      }
    }
  }
});

test('Level 56 keeps both baskets clear of stacked hints and progress', async ({ page }) => {
  await openPuzzle(page, /split-second exchange/i);
  await page.getByRole('button', { name: 'Show hint 1 of 3' }).click();
  await page.getByTitle('Run contraption (Space)').click();
  await expect(page.locator('[data-kind=progress]')).toBeVisible();
  const messages = (await page.locator('.board-messages').boundingBox())!;
  expect(messages.x).toBeGreaterThan((await boardPoint(page, 120 + 52, 620)).x);
  expect(messages.x + messages.width).toBeLessThan((await boardPoint(page, 1180 - 52, 560)).x);
});

test('dragging back to the tray cancels placement and clicking still adds a part', async ({ page }) => {
  await openPuzzle(page, /first roll/i);
  const plank = page.getByRole('button', { name: /plank, 2 remaining/i });
  const tray = (await plank.boundingBox())!;
  const drop = await boardPoint(page, 500, 340);
  await plank.hover();
  await page.mouse.down();
  await page.mouse.move(drop.x, drop.y);
  const wood = (await page.locator('.workshop-backdrop').boundingBox())!;
  const field = (await page.locator('.playfield canvas').boundingBox())!;
  const guides = page.locator('.placement-guides path');
  await expect(guides).toBeVisible();
  const axes = await guides.evaluate(path => path.getBoundingClientRect());
  expect(axes.width).toBeCloseTo(wood.width - 2 * 24 * field.width / 1280, 1);
  expect(axes.y).toBeCloseTo(wood.y + 24 * field.width / 1280, 1);
  expect(axes.y + axes.height).toBeCloseTo(field.y + field.height - 24 * field.width / 1280, 1);
  await page.mouse.move(tray.x + tray.width / 2, tray.y + tray.height / 2);
  await page.mouse.up();
  await expect(plank).toBeVisible();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  await plank.click();
  await expect(page.getByRole('button', { name: /plank, 1 remaining/i })).toBeVisible();
});

test('right-aligned goals and hints stay clear of the parts tray', async ({ page }) => {
  await openPuzzle(page, /air mail/i);
  await page.getByRole('button', { name: 'Show hint 1 of 3' }).click();
  await expect(page.locator('[data-kind=hint]')).toBeVisible();

  for (const [width, height] of [[1440, 900], [1920, 720], [1024, 700]]) {
    await page.setViewportSize({ width, height });
    const trayLeft = await page.locator('.parts-tray').evaluate(tray => tray.getBoundingClientRect().left);
    const messageRight = await page.locator('.board-messages').evaluate(box => box.getBoundingClientRect().right);
    expect(messageRight).toBeLessThan(trayLeft);
  }
});

test('reveals puzzle hints one step at a time', async ({ page }) => {
  await openPuzzle(page, /first roll/i);
  const hint = page.locator('[data-kind=hint]');
  await expect(hint).toHaveCount(0);
  await page.getByRole('button', { name: 'Show hint 1 of 3' }).click();
  await expect(hint).toContainText('Carry the fall forward in two small steps.');
  await expect(hint).not.toContainText('Match the slope');
  await page.getByRole('button', { name: 'Show hint 2 of 3' }).click();
  await expect(hint).toContainText('Match the slope');
  await page.getByRole('button', { name: 'Show hint 3 of 3' }).click();
  await expect(hint).toContainText('The outline shows one place to put the plank.');
  await page.getByRole('button', { name: 'Hide puzzle hint' }).click();
  await expect(hint).toHaveCount(0);
});

test('counts down to an automatic return to Build after an unsuccessful run', async ({ page }) => {
  await openPuzzle(page, /first roll/i);
  const auto = page.getByRole('button', { name: 'Auto reset on failure' });
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
  await page.getByTitle('Speed: Normal (1x)').click();
  await page.getByTitle('Speed: Slow-Mo (0.25x)').click();
  await page.getByTitle('Run contraption (Space)').click();
  await expect(page.getByText(/auto reset in \ds/i)).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Back to Build.', { timeout: 9000 });
  await expect(page.getByTitle('Run contraption (Space)')).toBeEnabled();
  await expect(page.getByRole('button', { name: /plank, 2 remaining/i })).toBeVisible();

  // The playfield is transparent over the wood where the ball fell off the ramp.
  const trailVisible = () => page.locator('.playfield canvas').evaluate((canvas: HTMLCanvasElement) => {
    const scale = canvas.width / 1280;
    const pixels = canvas.getContext('2d')!.getImageData(450 * scale, 360 * scale, 200 * scale, 200 * scale);
    return pixels.data.some(value => value > 0);
  });
  await expect.poll(trailVisible).toBe(true);
  await page.getByRole('button', { name: 'View options' }).click();
  const trails = page.getByRole('button', { name: 'Ball ghost trails' });
  await trails.click();
  await expect.poll(trailVisible).toBe(false);
  await expect(page.getByRole('button', { name: 'Placement guides' })).toHaveAttribute('aria-pressed', 'true');
  await trails.click();
  await expect.poll(trailVisible).toBe(true);
});

test('the spring aim arrow follows the launch angle in Build', async ({ page }) => {
  await openPuzzle(page, /spring fling/i);
  await dropPart(page, /spring, 1 remaining/i, 700, 500);
  const canvas = page.locator('.playfield > canvas');
  const colorAt = (x: number, y: number) => canvas.evaluate((node, point) => {
    const board = node as HTMLCanvasElement;
    const ctx = board.getContext('2d')!;
    return Array.from(ctx.getImageData(
      Math.round(point.x / 1280 * board.width), Math.round(point.y / 720 * board.height), 1, 1,
    ).data);
  }, { x, y });
  const teal = [61, 103, 109, 255];
  await expect.poll(() => colorAt(700, 438)).toEqual(teal);
  await page.keyboard.press('e');
  await expect.poll(() => colorAt(716, 440)).toEqual(teal);
  await expect.poll(() => colorAt(700, 438)).not.toEqual(teal);
});

test('the level goal times out and can be reopened independently of hints', async ({ page }) => {
  await page.clock.install();
  await openPuzzle(page, /air mail/i);
  const goal = page.locator('[data-kind=goal]');
  await expect(goal).toBeVisible();
  await page.getByRole('button', { name: 'Show hint 1 of 3' }).click();
  await page.clock.fastForward(4100);
  await expect(goal).toBeHidden();
  await expect(page.locator('[data-kind=hint]')).toBeVisible();

  await page.getByRole('button', { name: 'Show level goal' }).click();
  await expect(goal).toBeVisible();
  await page.clock.fastForward(4100);
  await expect(goal).toBeHidden();
  await expect(page.locator('[data-kind=hint]')).toBeVisible();
});

test('sandbox toolbox thumbnails render at full display resolution across resizes', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  try {
    await page.goto('/');
    await page.getByRole('button', { name: /sandbox/i }).click();
    await page.getByTitle('Drive', { exact: true }).click();
    const canvases = page.locator('.sandbox-tray .tray-item canvas');
    const measure = () => canvases.evaluateAll(nodes => nodes.map(node => {
      const canvas = node as HTMLCanvasElement;
      const rect = canvas.getBoundingClientRect();
      return {
        width: canvas.width,
        height: canvas.height,
        expected: Math.round(rect.width * window.devicePixelRatio),
        filter: getComputedStyle(canvas).filter,
      };
    }));
    for (const [width, height] of [[1920, 1080], [2560, 1440], [1101, 561]] as const) {
      await page.setViewportSize({ width, height });
      await expect(canvases.first()).toBeVisible();
      await expect.poll(async () => {
        const items = await measure();
        if (!items.length) return ['No toolbox thumbnails found'];
        return items.filter(item =>
          Math.abs(item.width - item.expected) > 1 ||
          item.width !== item.height ||
          item.filter.includes('saturate')
        );
      }).toEqual([]);
    }
  } finally {
    await context.close();
  }
});

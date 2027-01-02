import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function solve(page: Page) {
  const part = button(page, 'Steel Ball, 1 remaining');
  const box = (await part.boundingBox())!;
  const board = (await page.locator('.playfield > canvas:visible').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(board.x + 800 / 1280 * board.width, board.y + 240 / 720 * board.height, { steps: 8 });
  await page.mouse.up();
  await expect(button(page, 'Steel Ball, 0 remaining')).toBeVisible();
  await page.getByTitle('Run contraption (Space)').filter({ visible: true }).click();
}

test('creates a puzzle, playtests it and shares a playable board without the sandbox solution', async ({ page, browser }) => {
  await page.goto('/');
  await button(page, 'Sandbox Mode').click();
  await button(page, 'Create puzzle').press('Space');
  await expect(page.getByText('Start with a working machine')).toBeVisible();
  await button(page, 'Build a machine').click();
  await button(page, 'Wind power').click();
  const original = await page.evaluate(() => localStorage.getItem('tim_build_sandbox'));
  await button(page, 'Create puzzle').click();
  const creator = page.getByRole('dialog', { name: 'Puzzle creator' });
  await creator.getByLabel('Puzzle title').fill('Special delivery');
  await creator.getByLabel('Hint').fill('Find the open basket.');
  await expect(creator.getByRole('combobox', { name: 'Basket' })).toHaveValue('filled');
  const preview = (await creator.getByLabel('Solution preview').boundingBox())!;
  await page.mouse.click(preview.x + preview.width * 460 / 1280, preview.y + preview.height * 300 / 720);
  await expect(creator.getByRole('combobox', { name: 'Steel Ball' })).toHaveValue('tray');
  await button(page, 'Check puzzle').click();
  const link = creator.getByLabel('Puzzle link');
  await expect(link).toHaveValue(/#puzzle=/);
  const url = await link.inputValue();
  await page.context().grantPermissions(['clipboard-write', 'clipboard-read']);
  await button(page, 'Copy link').click();
  await expect(button(page, 'Copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  await button(page, 'Playtest').click();
  await expect(creator).toBeHidden();
  await expect(page.getByText('Fill the basket.', { exact: true })).toBeVisible();
  await solve(page);
  await expect(page.getByRole('dialog', { name: /Playtest complete/ })).toBeVisible({ timeout: 10000 });
  await button(page, 'Back to creator').click();
  await expect(link).toHaveValue(url);
  expect(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('tim_build_shared')))).toBe(false);
  await creator.getByLabel('Puzzle title').fill('Another delivery');
  await expect(link).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(creator).toHaveCount(0);
  await expect(button(page, 'Undo')).toBeEnabled();
  expect(await page.evaluate(() => localStorage.getItem('tim_build_sandbox'))).toBe(original);
  await page.reload();
  await button(page, 'Sandbox Mode').click();
  await button(page, 'Create puzzle').click();
  await expect(creator.getByLabel('Puzzle title')).toHaveValue('Another delivery');
  await expect(creator.getByRole('combobox', { name: 'Steel Ball' })).toHaveValue('tray');

  const recipient = await browser.newPage();
  try {
    await recipient.goto(url);
    await expect(recipient.getByTitle('Special delivery')).toBeVisible();
    await button(recipient, 'Show hint 1 of 1').click();
    await expect(recipient.getByText(/Find the open basket/)).toBeVisible();
    await solve(recipient);
    await expect(recipient.getByRole('dialog', { name: /Puzzle complete/ })).toBeVisible({ timeout: 10000 });
    await expect(recipient.locator('.victory-code, .workshop-code')).toHaveCount(0);
    await recipient.reload();
    await expect(button(recipient, 'Steel Ball, 0 remaining')).toBeVisible();
    await button(recipient, 'Clear board').click();
    await expect(button(recipient, 'Steel Ball, 1 remaining')).toBeVisible();
    await button(recipient, 'Undo').click();
    await recipient.getByTitle('Run contraption (Space)').click();
    await button(recipient, 'All Levels').click();
    await expect(button(recipient, 'Sandbox Mode')).toBeVisible();
    expect(new URL(recipient.url()).hash).toBe('');
    expect(await recipient.evaluate(() => ['tim_build_sandbox', 'tim_completed_levels_v1', 'tim_puzzle_records_v1']
      .map(key => localStorage.getItem(key)))).toEqual([null, null, null]);
  } finally {
    await recipient.close();
  }
});

test('rejects broken puzzle links without blocking the level picker', async ({ page }) => {
  await page.goto('/#puzzle=truncated');
  await expect(page.getByRole('alert')).toContainText('invalid');
  await button(page, 'Back to Levels').click();
  await expect(button(page, 'Sandbox Mode')).toBeVisible();
});

test.describe('phone creator', () => {
  test.use({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true });
  test('assigns a new goal from the workshop menu and returns from playtest', async ({ page }) => {
    await page.goto('/');
    await button(page, 'Sandbox Mode').tap();
    await button(page, 'Demos').tap();
    await button(page, 'Wind power').tap();
    await button(page, 'Workshop menu').tap();
    await button(page, 'Create puzzle').tap();
    const creator = page.getByRole('dialog', { name: 'Puzzle creator' });
    await creator.getByLabel('Puzzle title').fill('Windy day');
    await creator.getByLabel('Basket', { exact: true }).selectOption('fixed');
    await expect(button(page, 'Check puzzle')).toBeDisabled();
    await creator.getByLabel('Windmill', { exact: true }).selectOption('powered');
    await creator.getByLabel('Fan', { exact: true }).selectOption('tray');
    await button(page, 'Check puzzle').tap();
    await expect(button(page, 'Playtest')).toBeInViewport();
    await expect(creator.getByLabel('Solution preview')).toBeInViewport({ ratio: 1 });
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await button(page, 'Copy link').tap();
    await expect(creator.getByText('Select and copy the link below.')).toBeVisible();
    await expect(creator.getByLabel('Puzzle link')).toHaveValue(/#puzzle=/);
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(button(page, 'Copy link')).toBeInViewport();
    await page.setViewportSize({ width: 667, height: 375 });
    await button(page, 'Playtest').tap();
    await expect(button(page, 'Fan, 1 remaining')).toBeVisible();
    await button(page, 'Workshop menu').tap();
    await button(page, 'Creator').tap();
    await expect(button(page, 'Copy link')).toBeVisible();
  });
});

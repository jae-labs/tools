import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context, baseURL }) => {
  await context.route('**/*', (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== baseURL) return route.abort();
    if (pathname.startsWith('/api/')) return route.fulfill({ status: 503, json: {} });
    return route.continue();
  });
});

test('updates the transfer ETA when size and speed change', async ({ page }) => {
  await page.goto('/#units');

  await page.locator('#eta-size').fill('1');
  await page.locator('#eta-speed').fill('80');

  await expect(page.locator('#eta-result')).toHaveText('1m 40s');
});

test('finds no matching tool and restores the list when search is cleared', async ({ page }) => {
  await page.goto('/#units');

  await page.getByRole('button', { name: 'Back to all tools' }).click();
  await page.getByRole('textbox', { name: 'Fuzzy search tools' }).fill('zzzzzzzz-not-a-tool');
  await expect(page.getByRole('option')).toHaveCount(0);

  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.getByRole('option', { name: 'Unit Converter' })).toBeVisible();
});

test('converts a color and applies a change to alpha', async ({ page }) => {
  await page.goto('/#color');

  await page.getByLabel('HEX or CSS Input (Live)').fill('#336699');
  await expect(page.locator('#color-out-rgb')).toHaveText('rgb(51, 102, 153)');

  await page.locator('#color-in-a').fill('50');
  await expect(page.locator('#color-out-rgb')).toHaveText('rgba(51, 102, 153, 0.5)');
});

test('calculates daily availability from recorded downtime', async ({ page }) => {
  await page.goto('/#sla');

  await page.getByRole('button', { name: 'REVERSE', exact: true }).click();
  await page.locator('#sla-reverse-period').selectOption('daily');
  await page.locator('#sla-reverse-down').fill('72s');

  await expect(page.getByText('99.91667%', { exact: true })).toBeVisible();
  await expect(page.locator('#tool-output').getByText('Daily (24h)', { exact: true })).toBeVisible();
});

test('opens a PNG and downloads the converted image locally', async ({ page }) => {
  await page.goto('/#image');
  const pixel = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r3sAAAAASUVORK5CYII=',
    'base64',
  );

  await page.locator('#img-file-input').setInputFiles({
    name: 'sample.png',
    mimeType: 'image/png',
    buffer: pixel,
  });
  await expect(page.locator('#img-out-w')).toHaveValue('1');
  await expect(page.locator('#img-out-h')).toHaveValue('1');

  const pendingDownload = page.waitForEvent('download');
  await page.locator('#img-download-btn').click();
  const download = await pendingDownload;
  expect(download.suggestedFilename()).toBe('sample-1x1.webp');
  expect(await download.failure()).toBeNull();
  const bytes = await readFile(await download.path());
  expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
  expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
});

test('rotates a rectangular image, center-crops it, and exports at the chosen dimensions', async ({ page }) => {
  await page.goto('/#image');
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 8;
    canvas.height = 4;
    const context = canvas.getContext('2d');
    context.fillStyle = '#336699';
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#img-file-input').setInputFiles({
    name: 'rectangle.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  });
  await expect(page.locator('#img-out-w')).toHaveValue('8');
  await expect(page.locator('#img-out-h')).toHaveValue('4');

  await page.getByRole('button', { name: 'Rotate 90°' }).click();
  await expect(page.locator('#img-out-w')).toHaveValue('4');
  await expect(page.locator('#img-out-h')).toHaveValue('8');
  await page.getByRole('button', { name: '1:1', exact: true }).click();
  await expect(page.locator('#img-crop-readout')).toHaveText('Crop: 4×4 @ (0, 2)');
  await page.locator('#img-out-w').fill('6');
  await expect(page.locator('#img-out-h')).toHaveValue('6');
  await page.getByRole('button', { name: 'PNG', exact: true }).click();
  await expect(page.locator('#img-out-size')).toHaveText(/^[0-9.]+ (B|KiB|MiB)$/);

  const pendingDownload = page.waitForEvent('download');
  await page.locator('#img-download-btn').click();
  const download = await pendingDownload;
  expect(download.suggestedFilename()).toBe('rectangle-6x6.png');
  const bytes = await readFile(await download.path());
  expect(bytes.toString('ascii', 12, 16)).toBe('IHDR');
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([6, 6]);

  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('#img-out-w')).toHaveValue('8');
  await expect(page.locator('#img-out-h')).toHaveValue('4');
});

test('clears stale regex substitution on invalid input and recovers when fixed', async ({ page }) => {
  await page.goto('/#regex');
  const pattern = page.getByPlaceholder('Enter regex pattern...');
  const result = page.locator('#rx-replaced');
  await pattern.fill('apples');
  await page.locator('#rx-test').fill('3 apples');
  await page.getByPlaceholder('Optional replacement template').fill('pears');
  await expect(result).toHaveText('3 pears');

  await pattern.fill('[');
  await expect(page.getByText(/Invalid RegExp/)).toBeVisible();
  await expect(result).toBeEmpty();

  await pattern.fill('apples');
  await expect(result).toHaveText('3 pears');
  await expect(page.getByText(/Invalid RegExp/)).toHaveCount(0);
});

test('interprets an explicit millisecond timestamp and parses a UTC date back', async ({ page }) => {
  await page.goto('/#epoch');
  await page.getByPlaceholder('e.g. 1700000000').fill('1000');
  await page.locator('#epoch-precision').selectOption('milliseconds');
  await page.getByRole('button', { name: 'CONVERT TIMESTAMP' }).click();
  await expect(page.getByText('1970-01-01T00:00:01.000Z', { exact: true })).toBeVisible();

  await page.locator('#ep-str').fill('1970-01-01T00:00:02Z');
  await page.getByRole('button', { name: 'PARSE STRING' }).click();
  await expect(page.locator('#tool-output')).toContainText('PARSED DATE · SECONDS');
  await expect(page.getByText('1970-01-01T00:00:02.000Z', { exact: true })).toBeVisible();
});

test('opens the URL inspector deep link and preserves an encoded space through swap', async ({ page }) => {
  await page.goto('/#url');
  const input = page.locator('#url-input');
  const output = page.locator('#url-output');
  await expect(input).toBeVisible();

  await page.getByLabel('Space ↔ +').check();
  await input.fill('blue & green');
  await expect(output).toHaveValue('blue+%26+green');
  await page.getByRole('button', { name: /SWAP/ }).click();
  await expect(input).toHaveValue('blue+%26+green');
  await expect(output).toHaveValue('blue & green');

  await input.focus();
  await page.keyboard.press('Escape');
  await expect(input).not.toBeFocused();
  await expect(input).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('textbox', { name: 'Fuzzy search tools' })).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
});

test('updates a workday estimate when a custom holiday is added or ignored', async ({ page }) => {
  await page.goto('/#days');
  await page.locator('#days-start').fill('2026-03-06');
  await page.locator('#tool-primary-input').fill('2');
  await page.locator('#days-hours').fill('6');
  const result = page.locator('#tool-output');
  await expect(result).toContainText('2026-03-10');
  await expect(result).toContainText('12 h @ 6h/d');
  await expect(result).toContainText('2 wknd · 0 hol');

  await page.locator('#days-custom').fill('2026-03-09');
  await expect(result).toContainText('2026-03-11');
  await expect(result).toContainText('2 wknd · 1 hol');
  await expect(result.getByRole('cell', { name: 'Custom Holiday', exact: true })).toBeVisible();

  await page.locator('#days-skip-holidays').uncheck();
  await expect(result).toContainText('2026-03-10');
  await expect(result).toContainText('2 wknd · 0 hol');
});

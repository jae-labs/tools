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

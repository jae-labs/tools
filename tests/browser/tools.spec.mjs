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

  await page.locator('#sla-reverse-down').fill('144 seconds');
  await expect(page.getByText('99.83333%', { exact: true })).toBeVisible();
});

test('schedules three Australian workdays for exactly 22.8 hours', async ({ page }) => {
  await page.goto('/#days');

  await page.locator('#days-start').fill('2026-01-05');
  await page.locator('#days-country').selectOption('AU');
  await expect(page.locator('#days-hours')).toHaveValue('7.6');
  await page.locator('#days-unit').selectOption('hours');
  await page.locator('#tool-primary-input').fill('22.8');

  const result = page.locator('#tool-output');
  await expect(result.getByText('2026-01-08 (Thursday)', { exact: true })).toBeVisible();
  await expect(result.getByText('3 d', { exact: true })).toBeVisible();

  await page.locator('#tool-primary-input').fill('22.81');
  await expect(result.getByText('2026-01-09 (Friday)', { exact: true })).toBeVisible();
  await expect(result.getByText('4 d (0.01h final)', { exact: true })).toBeVisible();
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
    // The magenta edges should be cropped out, and the four colors expose rotation direction.
    for (const [color, x, y, width, height] of [
      ['#ff00ff', 0, 0, 8, 4],
      ['#ff0000', 2, 0, 2, 2],
      ['#00ff00', 4, 0, 2, 2],
      ['#0000ff', 2, 2, 2, 2],
      ['#ffff00', 4, 2, 2, 2],
    ]) {
      context.fillStyle = color;
      context.fillRect(x, y, width, height);
    }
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

  const quadrantPixels = await page.evaluate(async (dataUrl) => {
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    // Sample one pixel inside each quadrant, away from interpolation at the crop edges.
    const right = canvas.width - 2;
    const bottom = canvas.height - 2;
    return [[1, 1], [right, 1], [1, bottom], [right, bottom]]
      .map(([x, y]) => Array.from(context.getImageData(x, y, 1, 1).data));
  }, `data:image/png;base64,${bytes.toString('base64')}`);
  expect(quadrantPixels).toEqual([
    [0, 0, 255, 255],
    [255, 0, 0, 255],
    [255, 255, 0, 255],
    [0, 255, 0, 255],
  ]);

  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('#img-out-w')).toHaveValue('8');
  await expect(page.locator('#img-out-h')).toHaveValue('4');
});

async function openReadyPngEditor(page) {
  await page.goto('/#image');
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#img-file-input').setInputFiles({
    name: 'snapshot.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  });
  await page.getByRole('button', { name: 'PNG', exact: true }).click();
  await expect(page.locator('#img-out-size')).toHaveText(/^[0-9.]+ (B|KiB|MiB)$/);
}

async function expectPngDownload(download, size) {
  expect(download.suggestedFilename()).toBe(`snapshot-${size}x${size}.png`);
  expect(await download.failure()).toBeNull();
  const bytes = await readFile(await download.path());
  expect(bytes.toString('ascii', 12, 16)).toBe('IHDR');
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([size, size]);
}

test('downloads the image at click-time dimensions while the editor is changing', async ({ page }) => {
  await openReadyPngEditor(page);
  const pendingDownload = page.waitForEvent('download');

  // Run the two edits and download click together, before the queued size preview can run.
  await page.evaluate(() => {
    const width = document.querySelector('#img-out-w');
    const resize = (value) => {
      width.value = value;
      width.dispatchEvent(new Event('input', { bubbles: true }));
    };
    resize('2');
    document.querySelector('#img-download-btn').click();
    resize('3');
  });

  await expect(page.locator('#img-out-h')).toHaveValue('3');
  await expectPngDownload(await pendingDownload, 2);
});

test('ignores a stale size-preview encode that finishes after another resize', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-06T14:15:30Z') });
  await openReadyPngEditor(page);
  await page.evaluate(() => {
    const nativeToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, ...options) {
      if (this.width === 2 && this.height === 2) {
        nativeToBlob.call(this, (blob) => {
          window.releaseOldImageEncode = () => callback(blob);
        }, ...options);
        return;
      }
      nativeToBlob.call(this, callback, ...options);
    };
  });

  await page.locator('#img-out-w').fill('2');
  await expect.poll(() => page.evaluate(() => typeof window.releaseOldImageEncode)).toBe('function');

  // Keep the new size preview pending while the actual old canvas encode is released.
  await page.clock.pauseAt(new Date('2026-03-06T14:20:30Z'));
  await page.evaluate(() => {
    const width = document.querySelector('#img-out-w');
    width.value = '3';
    width.dispatchEvent(new Event('input', { bubbles: true }));
    window.releaseOldImageEncode();
  });
  const pendingDownload = page.waitForEvent('download');
  await page.locator('#img-download-btn').evaluate((button) => button.click());
  await expectPngDownload(await pendingDownload, 3);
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

test('round-trips structured data and replaces a parse error with a fresh result', async ({ page }) => {
  await page.goto('/#jsonsort');
  await page.getByRole('tab', { name: 'Data Converter' }).click();
  const source = page.locator('#dc-input');
  const result = page.locator('#tool-output pre');
  const fruit = { fruit: 'pear', counts: [3, 5], ripe: true };

  await source.fill(JSON.stringify(fruit));
  await expect(result).toHaveText('fruit: pear\ncounts:\n  - 3\n  - 5\nripe: true');
  await page.getByRole('button', { name: 'Swap', exact: true }).click();
  await expect(page.locator('#dc-from')).toHaveValue('yaml');
  await expect(page.locator('#dc-to')).toHaveValue('json');
  await expect.poll(async () => JSON.parse(await result.innerText())).toEqual(fruit);

  await page.getByRole('button', { name: 'Swap', exact: true }).click();
  await expect(page.locator('#dc-from')).toHaveValue('json');
  await source.fill('{"fruit":');
  await expect(result).toHaveCount(0);
  await expect(page.getByText('[ERROR]', { exact: true })).toBeVisible();
  await source.fill('{"fruit":"plum"}');
  await expect(result).toHaveText('fruit: plum');
  await expect(page.getByText('[ERROR]', { exact: true })).toHaveCount(0);
});

test('ignores JSON key order while still showing changed values', async ({ page }) => {
  await page.goto('/#diff');
  await page.getByLabel('Original (A)').fill('{"size":3,"fruit":"pear"}');
  const modified = page.getByLabel('Modified (B)');
  await modified.fill('{"fruit":"pear","size":3}');
  await expect(page.getByText('Inputs are identical')).toHaveCount(0);

  await page.getByLabel('Format & Sort JSON first').check();
  await expect(page.getByText('Inputs are identical')).toBeVisible();

  await modified.fill('{"fruit":"pear","size":4}');
  await expect(page.getByText('Inputs are identical')).toHaveCount(0);
  await expect(page.getByText('+1 added', { exact: true })).toBeVisible();
  await expect(page.getByText('-1 removed', { exact: true })).toBeVisible();
  await expect(page.getByText('"size": 3', { exact: true })).toBeVisible();
  await expect(page.getByText('"size": 4', { exact: true })).toBeVisible();
});

test('opens ancestors of a nested JSON match and preserves its exact path', async ({ page }) => {
  await page.goto('/#jsonbrowser');
  await page.getByPlaceholder('Paste any JSON object or array here...')
    .fill('{"inventory":[{"item.name":"pear"},{"item.name":"plum"}]}');
  await page.getByRole('button', { name: 'COLLAPSE ALL' }).click();
  const item = page.getByRole('button', { name: /item\.name.*"plum"/ });
  await expect(item).toHaveCount(0);

  await page.getByPlaceholder('Search keys or values in tree...').fill('plum');
  await expect(page.getByText('1 match', { exact: true })).toBeVisible();
  await item.click();
  await expect(page.locator('#jb-selected-path')).toHaveText('$.inventory[1]["item.name"]');
});

test('shows the next weekday runs in UTC after the Friday slot has passed', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-03-06T14:15:30Z'));
  await page.goto('/#cron');
  await page.getByRole('button', { name: 'Weekdays', exact: true }).click();
  const rows = page.getByRole('row');
  const firstRun = rows.filter({ has: page.getByRole('cell', { name: '#1', exact: true }) });
  const secondRun = rows.filter({ has: page.getByRole('cell', { name: '#2', exact: true }) });
  await expect(firstRun).toContainText('2026-03-09 14:15:00 UTC');
  await expect(secondRun).toContainText('2026-03-10 14:15:00 UTC');
});

test('recalculates bag quantities and cost for multiple beds with settling', async ({ page }) => {
  await page.goto('/#soil');
  await page.getByRole('button', { name: '2.4×1.2m × 30cm (8×4ft)', exact: true }).click();
  await page.getByLabel('Beds Qty').fill('2');
  await page.getByLabel('Settling +%').selectOption('10');
  await page.getByLabel('Bag Size (Litres)').fill('50');
  await page.getByLabel('Price per Bag (€ optional)').fill('3');

  const litres = page.locator('#soil-stats-output');
  const shopping = page.locator('#soil-custom-summary');
  await expect(litres.getByTitle('1,901 L', { exact: true })).toBeVisible();
  await expect(shopping).toContainText('39 bags');
  await expect(shopping).toContainText('€117');

  await page.getByLabel('Settling +%').selectOption('0');
  await expect(litres.getByTitle('1,728 L', { exact: true })).toBeVisible();
  await expect(shopping).toContainText('35 bags');
  await expect(shopping).toContainText('€105');
});

test('edits the optional paint price with custom coverage selected', async ({ page }) => {
  await page.goto('/#paint');
  await page.getByRole('button', { name: 'Feature Wall (4×2.4m)', exact: true }).click();
  await page.locator('#paint-coats').selectOption('1');
  await page.locator('#paint-buffer').selectOption('0');

  const price = page.getByRole('spinbutton', { name: 'Price (€ / L, opt.)', exact: true });
  const finish = page.locator('#paint-finish');
  const cost = page.getByText('Est. Cost', { exact: true }).locator('..');
  await price.fill('10');
  await expect(cost.getByText('€10.00', { exact: true })).toBeVisible();

  await finish.selectOption('custom');
  await page.getByRole('spinbutton', { name: 'Coverage (m²/L)', exact: true }).fill('4');
  await expect(price).toHaveValue('10');
  await expect(cost.getByText('€25.00', { exact: true })).toBeVisible();
  await price.fill('0');
  await expect(cost.getByText('--', { exact: true })).toBeVisible();
  await price.fill('12');
  await expect(cost.getByText('€30.00', { exact: true })).toBeVisible();

  await finish.selectOption('matt');
  await expect(page.getByRole('spinbutton', { name: 'Coverage (m²/L)', exact: true })).toHaveCount(0);
  await expect(price).toHaveValue('12');
  await expect(cost.getByText('€12.00', { exact: true })).toBeVisible();
});

test('does not buy an extra soil bag for a bed that takes exactly 40 litres', async ({ page }) => {
  await page.goto('/#soil');
  await page.getByLabel('Settling +%').selectOption('0');
  await page.getByLabel('Length unit').selectOption('cm');
  await page.getByLabel('Width unit').selectOption('cm');
  await page.getByLabel('Depth unit').selectOption('cm');
  await page.getByLabel('Length', { exact: true }).fill('80');
  await page.getByLabel('Width', { exact: true }).fill('50');
  await page.getByLabel('Depth / Thickness').fill('10');
  await page.getByLabel('Bag Size (Litres)').fill('40');
  await page.getByLabel('Price per Bag (€ optional)').fill('3');

  const standard = page.getByText('40L Bags', { exact: true }).locator('..');
  const custom = page.locator('#soil-custom-summary');
  await expect(page.locator('#soil-stats-output').getByTitle('40 L', { exact: true })).toBeVisible();
  await expect(standard.getByText('1', { exact: true })).toBeVisible();
  await expect(standard).toContainText('Exact: 1');
  await expect(custom).toContainText(/\b1 bag\b/);
  await expect(custom.getByText('· €3', { exact: true })).toBeVisible();

  await page.getByLabel('Depth / Thickness').fill('10.1');
  await expect(standard.getByText('2', { exact: true })).toBeVisible();
  await expect(standard).toContainText('Exact: 1.01');
  await expect(custom).toContainText('2 bags');
  await expect(custom.getByText('· €6', { exact: true })).toBeVisible();
});

test('preserves string values in XML conversion when scalar parsing is off', async ({ page }) => {
  await page.goto('/#jsonsort');
  await page.getByRole('tab', { name: 'XML → JSON' }).click();
  await page.locator('#xml-input').fill('<order number="0012"><paid>false</paid><items>3</items></order>');
  await page.locator('#xml-indent').selectOption('0');
  const output = page.locator('#xml-output');
  await expect(output).toHaveValue('{"order":{"@number":"0012","paid":false,"items":3}}');

  await page.getByLabel('Parse Numbers / Booleans').uncheck();
  await page.locator('#xml-prefix').selectOption('_');
  await expect(output).toHaveValue('{"order":{"_number":"0012","paid":"false","items":"3"}}');
});

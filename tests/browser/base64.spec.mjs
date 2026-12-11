import { expect, test } from '@playwright/test';

test('round-trips an unpadded URL-safe encoding of a multibyte character', async ({ context, page, baseURL }) => {
  await context.route('**/*', (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== baseURL || pathname.startsWith('/api/')) return route.abort();
    return route.continue();
  });
  await page.goto('/#base64');
  const input = page.locator('#b64-input');
  const output = page.locator('#b64-output');
  await input.fill('🍐');
  await expect(output).toHaveValue('8J+NkA==');

  await page.getByLabel('URL-Safe (- / _)').check();
  await page.getByLabel('Strip Padding (=)').check();
  await expect(output).toHaveValue('8J-NkA');
  await page.getByRole('button', { name: /SWAP/ }).click();
  await expect(input).toHaveValue('8J-NkA');
  await expect(output).toHaveValue('🍐');
  await expect(page.getByText('DECODED BYTES', { exact: true }).locator('..')).toContainText('4 B');

  await input.fill('8J-Nk*');
  await expect(output).toHaveValue('');
  await expect(page.getByText('[ERROR]', { exact: true })).toBeVisible();
});

import { expect, test } from '@playwright/test';

test('joins the arena and displays other players', async ({ context, page, baseURL }) => {
  await context.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== baseURL || pathname.startsWith('/api/')) return route.abort();
    return route.continue();
  });
  await page.addInitScript(() => {
    class MockSocket {
      static OPEN = 1;
      readyState = 1;
      constructor() { queueMicrotask(() => this.onopen?.()); }
      send(message) {
        if (JSON.parse(message).type !== 'join') return;
        queueMicrotask(() => {
          this.onmessage?.({ data: JSON.stringify({ type: 'joined', id: 'alice' }) });
          this.onmessage?.({ data: JSON.stringify({ type: 'state', size: 48, food: [], players: [
            { id: 'alice', name: 'Alice', colour: '#00ffff', body: [{ x: 1, y: 1 }], alive: true, score: 2 },
            { id: 'bob', name: 'Bob', colour: '#f3eb2c', body: [{ x: 3, y: 1 }], alive: true, score: 1 },
          ] }) });
        });
      }
      close() { this.readyState = 3; }
    }
    window.WebSocket = MockSocket;
  });
  await page.goto('/#snake');
  await expect(page.getByLabel('Arena region')).toHaveValue(baseURL);
  const regionKeyWasBlocked = await page.getByLabel('Arena region').evaluate(element => {
    element.focus();
    return !element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
  });
  expect(regionKeyWasBlocked).toBe(false);
  await page.getByLabel('Nickname').fill('Alice');
  await page.getByRole('button', { name: 'JOIN ARENA' }).click();
  await expect(page.getByRole('status')).toContainText('Connected');
  await expect(page.locator('#snake-leaderboard')).toContainText('Alice (you)');
  await expect(page.locator('#snake-leaderboard')).toContainText('Bob');
  await expect(page.getByRole('button', { name: 'Move left' })).toBeVisible();
});

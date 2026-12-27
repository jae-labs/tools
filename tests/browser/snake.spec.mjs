import { expect, test } from '@playwright/test';

test('joins the arena and displays other players', async ({ context, page, baseURL }) => {
  await context.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== baseURL || pathname.startsWith('/api/')) return route.abort();
    return route.continue();
  });
  await page.addInitScript(() => {
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (text === 'Alice') window.snakeNameFont = this.font;
      return fillText.call(this, text, ...args);
    };
    class MockSocket {
      static OPEN = 1;
      readyState = 1;
      constructor() { window.snakeSocket = this; queueMicrotask(() => this.onopen?.()); }
      send(message) {
        window.snakeLastAction = JSON.parse(message).type;
        if (window.snakeLastAction !== 'join') return;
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
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#snake');
  await expect(page.getByLabel('Arena region')).toHaveValue(baseURL);
  const regionKeyWasBlocked = await page.getByLabel('Arena region').evaluate(element => {
    element.focus();
    return !element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
  });
  expect(regionKeyWasBlocked).toBe(false);
  const nameInput = page.getByLabel('Player name');
  expect((await nameInput.boundingBox()).width).toBeGreaterThan(200);
  await nameInput.fill('Alice');
  await expect(page.getByRole('button', { name: 'JOIN ARENA' })).toHaveClass(/hero-cta-primary/);
  await page.getByRole('button', { name: 'JOIN ARENA' }).click();
  await expect(page.getByRole('status')).toContainText('Connected');
  await expect(page.locator('#snake-leaderboard')).toContainText('Alice (you)');
  await expect(page.locator('#snake-leaderboard')).toContainText('Bob');
  await expect(page.locator('#snake-overlay')).toBeHidden();
  await expect(page.locator('#snake-count')).toHaveText('2 players');
  await expect.poll(() => page.evaluate(() => window.snakeNameFont)).toContain('36px');
  await page.evaluate(() => window.snakeSocket.onmessage({ data: JSON.stringify({ type: 'state', size: 48, food: [], players: [
    { id: 'alice', name: 'Alice', colour: '#00ffff', body: [{ x: 1, y: 1 }], alive: false, score: 2 },
  ] }) }));
  await expect(page.getByText('Game over')).toBeVisible();
  await page.getByRole('button', { name: 'PLAY AGAIN' }).click();
  expect(await page.evaluate(() => window.snakeLastAction)).toBe('respawn');
  await expect(page.getByRole('button', { name: 'Move left' })).toBeVisible();
  await page.getByRole('button', { name: 'LEAVE ARENA' }).click();
  await expect(nameInput).toBeEnabled();
  await expect(page.getByLabel('Arena region')).toBeEnabled();
  await expect(page.locator('#snake-overlay')).toBeVisible();
});

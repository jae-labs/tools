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
      if (text === 'Alice' || text === 'Bob') window.snakeNameDrawn = true;
      return fillText.call(this, text, ...args);
    };
    const roundRect = CanvasRenderingContext2D.prototype.roundRect;
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, width, ...args) {
      if (this.fillStyle === '#00ffff' && width === 13) (window.snakeSegmentPositions ??= []).push(x);
      return roundRect.call(this, x, y, width, ...args);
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
          this.onmessage?.({ data: JSON.stringify({ type: 'state', size: 48, food: [], obstacles: [{ x: 4, y: 1 }], players: [
            { id: 'alice', name: 'Alice', colour: '#00ffff', body: [{ x: 0, y: 1 }, { x: 47, y: 1 }], alive: true, score: 2 },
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
  expect(await page.evaluate(() => window.snakeNameDrawn)).toBeUndefined();
  expect(await page.evaluate(() => window.snakeSegmentPositions)).toEqual(expect.arrayContaining([1, 706]));
  const obstaclePixel = await page.locator('#snake-canvas').evaluate(canvas => {
    return [...canvas.getContext('2d').getImageData(67, 22, 1, 1).data];
  });
  expect(obstaclePixel[0]).toBeGreaterThan(100);
  const mobileCanvas = await page.locator('#snake-canvas').boundingBox();
  expect(Math.abs(mobileCanvas.width - mobileCanvas.height)).toBeLessThan(2);
  expect(mobileCanvas.height).toBeLessThanOrEqual(844 * 0.7 + 2);
  await page.setViewportSize({ width: 1280, height: 720 });
  const desktopCanvas = await page.locator('#snake-canvas').boundingBox();
  expect(Math.abs(desktopCanvas.width - desktopCanvas.height)).toBeLessThan(2);
  expect(desktopCanvas.height).toBeLessThanOrEqual(720 * 0.7 + 2);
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


test('lists Multiplayer Snake in the Games category', async ({ context, page, baseURL }) => {
  await context.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== baseURL || pathname.startsWith('/api/')) return route.abort();
    return route.continue();
  });
  await page.goto('/');
  const games = page.locator('#tool-options > div').filter({ has: page.getByText('Games', { exact: true }) });
  await expect(games.getByRole('option', { name: 'Multiplayer Snake' })).toBeVisible();
  await games.getByRole('option', { name: 'Multiplayer Snake' }).click();
  await expect(page).toHaveURL(/#snake$/);
  await expect(page.getByRole('heading', { name: 'Multiplayer Snake' })).toBeVisible();
});

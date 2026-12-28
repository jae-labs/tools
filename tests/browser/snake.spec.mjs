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
    class MockSocket {
      static OPEN = 1;
      readyState = 1;
      constructor() { window.snakeSocket = this; queueMicrotask(() => this.onopen?.()); }
      send(message) {
        window.snakeInput = JSON.parse(message); window.snakeLastAction = window.snakeInput.type;
        if (window.snakeLastAction !== 'join') return;
        window.joinLook = window.snakeInput.look;
        window.joinName = window.snakeInput.name;
        queueMicrotask(() => {
          this.onmessage?.({ data: JSON.stringify({ type: 'joined', id: 'alice' }) });
          this.onmessage?.({ data: JSON.stringify({ type: 'state', food: [[50,50]], pickups: [{ x: 0, y: -150, kind: 'magnet' }], drops: [[1, 0, 100, '#ff0099']], players: [
            { id: 'alice', name: 'Alice', look: window.joinLook, powers: { magnet: 90 }, colour: '#ff9952', angle: 0, body: [[0,0],[2872,0],[2864,0],[2856,0]], alive: true, score: 2 },
            { id: 'bob', name: 'Bob', look: 2, colour: '#ffcd62', angle: 0, body: [[50,100],[42,100],[34,100]], alive: true, score: 1 },
            { id: 'bot-Flux', bot: true, name: 'Flux', look: 3, colour: '#ff5448', angle: 0, body: [[100,0],[92,0],[84,0]], alive: true, score: 4 },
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
  const preview = page.locator('#snake-preview');
  const original = await preview.evaluate(canvas => canvas.toDataURL());
  await page.getByRole('button', { name: 'Previous style' }).click();
  await expect(page.locator('.snake-look strong')).toHaveText('Cosmic DJ');
  await page.getByRole('button', { name: 'Next style' }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.snake-look strong')).toHaveText('Viking');
  expect(await preview.evaluate(canvas => canvas.toDataURL())).not.toBe(original);
  await expect(page.locator('#cli-section')).toBeHidden();
  await expect(page.locator('#workspace-desc')).toBeHidden();
  await expect(page.locator('.snake-tips')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeInViewport();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  expect(await page.evaluate(() => window.joinLook)).toBe(1);
  await expect(page.locator('#snake-connection')).toContainText('Connected');
  await expect(page.locator('#snake-leaderboard')).toContainText('Alice (you)');
  await expect(page.locator('#snake-leaderboard')).toContainText('Bob');
  await expect(page.locator('#snake-end')).toBeHidden();
  await expect(page.locator('#snake-count')).toHaveText('2 players · 1 bot');
  await expect(page.locator('#snake-leaderboard')).toContainText('Flux [BOT]');
  await expect(page.locator('#snake-stats')).toContainText('Rank 2/3');
  expect(await page.evaluate(() => window.snakeNameDrawn)).toBeUndefined();
  await expect(page.locator('#snake-effects')).toContainText('Super Magnet 5s');
  const canvas = page.locator('#snake-canvas');
  await expect.poll(() => canvas.evaluate(el => {
    const ctx = el.getContext('2d');
    const pixel = (x, y) => [...ctx.getImageData(el.width / 2 + x, el.height / 2 + y, 1, 1).data];
    return [pixel(-16, 0)[0] > 100, pixel(57, 0)[0] > 100, pixel(24, 68)[0] > 120 && pixel(24, 68)[2] < 120, pixel(34, 34)[2] > 100,
      pixel(0, 68).slice(0, 3).every(channel => channel > 235),
      pixel(11, 68)[0] > pixel(11, 68)[1] + 45,
      pixel(12, 0)[2] > 150 && pixel(80, 0)[2] < 100];
  })).toEqual([true, true, true, true, true, true, true]);
  const touch = await context.newCDPSession(page);
  const finger = { x: 122, y: 522, id: 1 };
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, y: 610 }] });
  await expect(page.locator('#snake-stick')).toBeVisible();
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...finger, y: 610 }, { x: 325, y: 770, id: 2 }] });
  await expect.poll(() => page.evaluate(() => window.snakeInput)).toEqual({ type: 'turn', angle: Math.PI / 2, boost: true });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#snake-stick')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.snakeInput.boost)).toBe(false);
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 720 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => canvas.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  }
  await page.mouse.move(800, 520);
  await page.mouse.down();
  await expect.poll(() => page.evaluate(() => window.snakeInput)).toEqual({ type: 'turn', angle: Math.PI / 4, boost: true });
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => window.snakeInput.boost)).toBe(false);
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => page.evaluate(() => window.snakeInput.angle)).toBe(-Math.PI / 2);
  await page.evaluate(() => window.snakeSocket.onmessage({ data: JSON.stringify({ type: 'state', food: [], players: [
    { id: 'alice', name: 'Alice', colour: '#00ffff', angle: 0, body: [[1,1]], alive: false, score: 2 },
  ] }) }));
  await expect(page.getByText('Game over')).toBeVisible();
  await page.getByRole('button', { name: 'PLAY AGAIN' }).click();
  expect(await page.evaluate(() => window.snakeLastAction)).toBe('respawn');
  await expect(page.locator('#snake-game')).toBeVisible();
  await page.getByRole('button', { name: 'LEAVE ARENA' }).click();
  await expect(nameInput).toBeEnabled();
  await expect(page.getByLabel('Arena region')).toBeEnabled();
  await expect(page.locator('#snake-join')).toBeVisible();
  await nameInput.fill('');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.joinName)).toMatch(/^Guest[0-9]{4}$/);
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

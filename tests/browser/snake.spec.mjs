import { expect, test } from '@playwright/test';

function installMockSnakeSocket(page) {
  return page.addInitScript(() => {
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
}

function installRoutes(context, baseURL) {
  return context.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== baseURL) return route.abort();
    if (pathname === '/api/snake/status') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ region: 'local', players: 4, bots: 7, capacity: 128, ts: Date.now() }),
      });
    }
    if (pathname === '/api/snake/leaderboard') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          region: 'local',
          entries: [
            { name: 'Nova99', score: 120, length: 258, gamesPlayed: 4, updatedAt: '2026-12-28T00:00:00.000Z' },
            { name: 'Pixel7', score: 85, length: 188, gamesPlayed: 2, updatedAt: '2026-12-28T00:00:00.000Z' },
          ],
          ts: Date.now(),
        }),
      });
    }
    if (pathname.startsWith('/api/')) return route.abort();
    return route.continue();
  });
}

test('joins the arena, picks server/background, uses double-tap boost and nearby radar', async ({ context, page, baseURL }) => {
  await installRoutes(context, baseURL);
  await installMockSnakeSocket(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#snake');

  // Server picker trigger displays live player count and latency.
  const serverBtn = page.locator('#snake-server-btn');
  await expect(serverBtn).toBeVisible();
  await expect(serverBtn).toContainText('4 online');
  await expect(serverBtn).toContainText('ms');
  await serverBtn.click();
  const serverDialog = page.locator('#snake-server-dialog');
  await expect(serverDialog).toBeVisible();
  await expect(serverDialog.locator('.snake-server-tile').first()).toContainText('4 online');
  await expect(serverDialog.locator('.snake-server-tile').first()).toContainText('ms');
  await serverDialog.locator('.snake-server-tile').first().click();
  await expect(serverDialog).toBeHidden();

  const nameInput = page.getByLabel('Player name');
  expect((await nameInput.boundingBox()).width).toBeGreaterThan(200);
  // Strict single-word alphanumeric + profanity checks keep player in lobby.
  await nameInput.fill('Alice Smith');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#snake-status')).toContainText('single word');
  await expect(page.locator('#snake-game')).toBeHidden();

  await nameInput.fill('Alice_1!');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#snake-status')).toContainText('letters and numbers only');
  await expect(page.locator('#snake-game')).toBeHidden();

  await nameInput.fill('fuck123');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#snake-status')).toContainText('not allowed');
  await expect(page.locator('#snake-game')).toBeHidden();

  await nameInput.fill('Alice');

  const preview = page.locator('#snake-preview');
  const cyberPreview = await preview.evaluate(canvas => canvas.toDataURL());
  // Background picker switches live preview theme and persists.
  const heartsBtn = page.getByRole('button', { name: 'Sweet Hearts' });
  await heartsBtn.click();
  await expect(heartsBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.snake-bg-label')).toContainText('Sweet Hearts');
  expect(await preview.evaluate(canvas => canvas.toDataURL())).not.toBe(cyberPreview);
  // Switch back to Cyber Hex so default arena pixel checks run against Cyber Hex.
  const cyberBtn = page.getByRole('button', { name: 'Cyber Hex' });
  await cyberBtn.click();
  await expect(cyberBtn).toHaveAttribute('aria-pressed', 'true');

  const original = await preview.evaluate(canvas => canvas.toDataURL());
  await page.getByRole('button', { name: 'Previous style' }).click();
  await expect(page.locator('.snake-look strong')).toHaveText('Cosmic DJ');
  await page.getByRole('button', { name: 'Next style' }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.snake-look strong')).toHaveText('Viking');
  expect(await preview.evaluate(canvas => canvas.toDataURL())).not.toBe(original);

  await expect(page.locator('#cli-section')).toBeHidden();
  await expect(page.locator('#workspace-desc')).toBeHidden();
  await expect(page.locator('.snake-controls-bar')).toBeVisible();
  await expect(page.locator('.snake-controls-bar')).toContainText('Drag anywhere');
  await expect(page.locator('.snake-controls-bar')).toContainText('Double-tap & hold');
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeInViewport();
  await page.getByRole('button', { name: 'Play', exact: true }).click();

  expect(await page.evaluate(() => window.joinLook)).toBe(1);
  await expect(page.locator('#snake-boost')).toHaveCount(0);
  await expect(page.locator('#snake-connection')).toContainText('Playing online');
  await expect(page.locator('#snake-leaderboard')).toBeVisible();
  await expect(page.locator('#snake-leaderboard')).toContainText('Alice (you)');
  await expect(page.locator('#snake-leaderboard')).toContainText('Bob');
  await expect(page.locator('#snake-leaderboard')).toContainText('Flux [BOT]');
  await expect(page.locator('#snake-count')).toHaveText('2 players · 1 bot');
  await expect(page.locator('#snake-end')).toBeHidden();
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
      pixel(22, 0)[2] < 140 && pixel(80, 0)[2] < 100];
  })).toEqual([true, true, true, true, true, true, true]);

  // Verify the bottom-left circular radar draws nearby opponent marker (Flux at +100, 0 in red).
  await expect.poll(() => canvas.evaluate(el => {
    const ctx = el.getContext('2d');
    const w = el.clientWidth;
    const h = el.clientHeight;
    const dpr = el.width / w;
    const size = Math.max(106, Math.min(144, Math.min(w, h) * 0.28));
    const r = size / 2;
    const left = Math.floor(16 * dpr);
    const top = Math.floor((h - size - 20) * dpr);
    const data = ctx.getImageData(left, top, Math.floor(size * dpr), Math.floor(size * dpr)).data;
    let foundOpponentRed = false;
    let foundPlayerWhite = false;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 200 && data[i + 1] < 120 && data[i + 2] < 120) foundOpponentRed = true;
      if (data[i] > 240 && data[i + 1] > 240 && data[i + 2] > 240) foundPlayerWhite = true;
    }
    return { foundOpponentRed, foundPlayerWhite, r };
  })).toMatchObject({ foundOpponentRed: true, foundPlayerWhite: true });

  // Single-finger drag steers without boosting.
  const touch = await context.newCDPSession(page);
  const finger = { x: 122, y: 522, id: 1 };
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, y: 610 }] });
  await expect(page.locator('#snake-stick')).toBeVisible();
  await expect(page.locator('#snake-stick')).not.toHaveClass(/boosting/);
  await expect.poll(() => page.evaluate(() => window.snakeInput)).toEqual({ type: 'turn', angle: Math.PI / 2, boost: false });

  // Second finger anywhere also activates boost.
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...finger, y: 610 }, { x: 325, y: 770, id: 2 }] });
  await expect.poll(() => page.evaluate(() => window.snakeInput)).toEqual({ type: 'turn', angle: Math.PI / 2, boost: true });
  await expect(page.locator('#snake-stick')).toHaveClass(/boosting/);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#snake-stick')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.snakeInput.boost)).toBe(false);

  // Far-apart taps should NOT trigger double-tap boost.
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 40, y: 400, id: 1 }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 320, y: 400, id: 1 }] });
  await expect(page.locator('#snake-stick')).toBeVisible();
  await expect(page.locator('#snake-stick')).not.toHaveClass(/boosting/);
  await expect.poll(() => page.evaluate(() => window.snakeInput.boost)).toBe(false);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#snake-stick')).toBeHidden();

  // Double-tap & hold close together activates boost and highlights joystick.
  const tapPoint = { x: 240, y: 420, id: 1 };
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tapPoint] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tapPoint] });
  await expect(page.locator('#snake-stick')).toBeVisible();
  await expect(page.locator('#snake-stick')).toHaveClass(/boosting/);
  await expect.poll(() => page.evaluate(() => window.snakeInput.boost)).toBe(true);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#snake-stick')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.snakeInput.boost)).toBe(false);

  // Mute toggle updates aria-pressed state cleanly.
  const muteBtn = page.locator('#snake-mute');
  await expect(muteBtn).toHaveAttribute('aria-pressed', 'false');
  await muteBtn.click();
  await expect(muteBtn).toHaveAttribute('aria-pressed', 'true');
  await muteBtn.click();
  await expect(muteBtn).toHaveAttribute('aria-pressed', 'false');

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

  // Case-insensitive WASD and 8-way diagonal steering.
  await page.keyboard.down('W');
  await expect.poll(() => page.evaluate(() => window.snakeInput.angle)).toBe(-Math.PI / 2);
  await page.keyboard.down('D');
  await expect.poll(() => page.evaluate(() => window.snakeInput.angle)).toBe(-Math.PI / 4);
  await page.keyboard.up('W');
  await page.keyboard.up('D');

  await page.evaluate(() => window.snakeSocket.onmessage({ data: JSON.stringify({ type: 'state', food: [], players: [
    { id: 'alice', name: 'Alice', colour: '#00ffff', angle: 0, body: [[1,1]], alive: false, score: 2 },
    { id: 'bob', name: 'Bob', look: 2, colour: '#ffcd62', angle: 0, body: [[50,100],[42,100],[34,100]], alive: true, score: 1 },
    { id: 'bot-Flux', bot: true, name: 'Flux', look: 3, colour: '#ff5448', angle: 0, body: [[100,0],[92,0],[84,0]], alive: true, score: 4 },
  ] }) }));
  const gameOver = page.locator('#snake-end');
  await expect(gameOver).toBeVisible();
  await expect(gameOver).toContainText('Game over');
  await expect(page.locator('#snake-end-ribbon')).toHaveText('NEW HIGH SCORE!');
  await expect(page.locator('#snake-result')).toHaveText('2');
  await expect(page.locator('#snake-end-best')).toHaveText('2');
  await expect(page.locator('#snake-end-rank')).toHaveText('#2 / 3');
  await expect(page.locator('#snake-end-motivation')).toContainText('high score');
  await expect(gameOver.locator('#snake-alltime-status')).toContainText('Online');
  await expect(gameOver.locator('#snake-alltime-board')).toContainText('Nova99');
  await expect(gameOver.locator('#snake-alltime-board')).toContainText('120');
  await expect(page.locator('#snake-respawn')).toBeInViewport();
  await expect(page.locator('#snake-game .hero-cta-sm')).toHaveCount(0);
  for (const id of ['#snake-leave', '#snake-respawn', '#snake-retry', '#snake-offline']) {
    await expect(page.locator(id)).toHaveClass(/snake-btn/);
  }
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.snakeLastAction)).toBe('respawn');
  await expect(page.locator('#snake-game')).toBeVisible();
  await page.getByRole('button', { name: 'LEAVE ARENA' }).click();
  await expect(page.locator('#snake-lobby-best')).toHaveText('BEST · 2');
  await expect(nameInput).toBeEnabled();
  await expect(serverBtn).toBeEnabled();
  await expect(page.locator('#snake-join')).toBeVisible();
  await nameInput.fill('');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.joinName)).toMatch(/^Guest[0-9]{4}$/);
});

test('renders Sweet Hearts arena background distinctly when selected', async ({ context, page, baseURL }) => {
  await installRoutes(context, baseURL);
  await installMockSnakeSocket(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#snakey');
  await expect(page.getByRole('heading', { name: 'Snakey' })).toBeVisible();

  await page.getByRole('button', { name: 'Cyber Hex' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#snake-connection')).toContainText('Playing online');
  const canvas = page.locator('#snake-canvas');
  const cyberPixel = await canvas.evaluate(el => {
    const ctx = el.getContext('2d');
    return [...ctx.getImageData(20, 200, 1, 1).data];
  });
  await page.getByRole('button', { name: 'LEAVE ARENA' }).click();

  await page.getByRole('button', { name: 'Sweet Hearts' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#snake-connection')).toContainText('Playing online');
  await expect.poll(() => canvas.evaluate((el, cyber) => {
    const ctx = el.getContext('2d');
    const p = [...ctx.getImageData(20, 200, 1, 1).data];
    return p[0] > cyber[0] + 15 || p[0] > p[2] + 5;
  }, cyberPixel)).toBe(true);
});

test('shows disconnect dialog with retry failure feedback and switches to offline play', async ({ context, page, baseURL }) => {
  await installRoutes(context, baseURL);
  await installMockSnakeSocket(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#snake');
  await page.getByLabel('Player name').fill('Alice');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#snake-connection')).toContainText('Playing online');

  // Drop active online connection.
  await page.evaluate(() => window.snakeSocket.onclose?.());
  const dialog = page.locator('#snake-disconnect');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Disconnected');
  await expect(dialog).toContainText('Check your signal');
  await expect(page.getByRole('button', { name: 'RETRY' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'CONTINUE OFFLINE' })).toBeVisible();
  await expect(page.locator('#snake-connection')).toContainText('Disconnected');

  // Make retry fail immediately so user sees still-unreachable message without "retry again".
  await page.evaluate(() => {
    class FailingSocket {
      readyState = 3;
      constructor() { queueMicrotask(() => this.onclose?.()); }
      send() {}
      close() {}
    }
    window.WebSocket = FailingSocket;
  });
  await page.getByRole('button', { name: 'RETRY' }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Still Disconnected');
  await expect(dialog).toContainText('still unreachable');
  await expect(dialog).not.toContainText(/retry again/i);
  await expect(page.getByRole('button', { name: 'PLAY OFFLINE' })).toBeVisible();

  // Switch to offline mode and verify live ranking stays visible with bots.
  await page.getByRole('button', { name: 'PLAY OFFLINE' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('#snake-connection')).toContainText('Playing offline');
  await expect(page.locator('#snake-leaderboard')).toBeVisible();
  await expect(page.locator('#snake-leaderboard')).toContainText('Alice (you)');
  await expect(page.locator('#snake-leaderboard')).toContainText('[BOT]');
  await expect(page.locator('#snake-stats')).toContainText('Score 2');
  await expect(page.locator('#snake-stats')).toContainText(/Rank \d+\/8/);
});

test('shows timeout-aware disconnect copy when server closes for inactivity', async ({ context, page, baseURL }) => {
  await installRoutes(context, baseURL);
  await installMockSnakeSocket(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#snake');
  await page.getByLabel('Player name').fill('Alice');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#snake-connection')).toContainText('Playing online');

  await page.evaluate(() => window.snakeSocket.onclose?.({ code: 1000, reason: 'Session timed out due to inactivity' }));
  const dialog = page.locator('#snake-disconnect');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Session Timed Out');
  await expect(dialog).toContainText('inactivity');
  await expect(dialog).not.toContainText('Check your signal');
});

test('stores and displays score when leaving arena while alive (online and offline)', async ({ context, page, baseURL }) => {
  await installRoutes(context, baseURL);
  await installMockSnakeSocket(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#snake');
  await page.getByLabel('Player name').fill('Alice');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#snake-connection')).toContainText('Playing online');
  await expect(page.locator('#snake-stats')).toContainText('Score 2');

  await page.getByRole('button', { name: 'LEAVE ARENA' }).click();
  expect(await page.evaluate(() => window.snakeLastAction)).toBe('leave');
  await expect(page.locator('#snake-lobby-best')).toHaveText('BEST · 2');
  expect(await page.evaluate(() => localStorage.getItem('snakey-best'))).toBe('2');

  const lastRun = page.locator('#snake-last-run');
  await expect(lastRun).toBeVisible();
  await expect(page.locator('#snake-last-run-title')).toHaveText('NEW HIGH SCORE!');
  await expect(page.locator('#snake-last-run-score')).toHaveText('2');
  await expect(page.locator('#snake-last-run-badge')).toContainText('Saved');
  await expect(page.locator('#snake-last-run-rank')).toHaveText('Rank #2/3');

  // Also verify leaving an offline run stores local best and shows Offline · Local best badge.
  await page.evaluate(() => {
    class FailingSocket {
      readyState = 3;
      constructor() { queueMicrotask(() => this.onclose?.()); }
      send() {}
      close() {}
    }
    window.WebSocket = FailingSocket;
  });
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#snake-disconnect')).toBeVisible();
  await page.getByRole('button', { name: 'PLAY OFFLINE' }).click();
  await expect(page.locator('#snake-connection')).toContainText('Playing offline');
  await page.getByRole('button', { name: 'LEAVE ARENA' }).click();
  await expect(lastRun).toBeVisible();
  await expect(page.locator('#snake-last-run-badge')).toContainText('Offline · Local best');
});

test('lists Snakey in the Games category', async ({ context, page, baseURL }) => {
  await installRoutes(context, baseURL);
  await page.goto('/');
  const games = page.locator('#tool-options > div').filter({ has: page.getByText('Games', { exact: true }) });
  await expect(games.getByRole('option', { name: 'Snakey' })).toBeVisible();
  await games.getByRole('option', { name: 'Snakey' }).click();
  await expect(page).toHaveURL(/#snake$/);
  await expect(page.getByRole('heading', { name: 'Snakey' })).toBeVisible();
});

import { styleId, suits } from '../src/shared/snake-styles.ts';
import { describe, expect, it } from 'vitest';
import { SnakeGame } from '../src/server/games/snake.ts';
import { SAFE_HEAD_RADIUS, SAFE_SPAWN_RADIUS, SPAWN_GRACE_TICKS } from '../src/shared/snake-engine.ts';
import { restoreTrail, radius, SIZE, START_LENGTH, MIN_LENGTH, MAX_BODY_LENGTH, delta } from '../src/shared/snake.ts';

function arena(random = () => .5) {
  const game = new SnakeGame(random, 0);
  game.join('a', 'Alice');
  game.join('b', 'Bob');
  const a = game.players.get('a')!, b = game.players.get('b')!;
  return { game, a, b };
}

describe('multiplayer snake', () => {
  it('separates spawns, reuses colours and removes disconnected players', () => {
    const { game, a, b } = arena();
    expect(game.join('a', 'Carol')).toBe(false);
    expect(game.snapshot().players.map(p => p.name)).toEqual(['Alice', 'Bob']);
    expect(a.colour).not.toBe(b.colour);
    const points = [...a.body, ...b.body, ...game.food];
    expect(new Set(points.map(p => JSON.stringify(p))).size).toBe(START_LENGTH * 2 + game.food.length);
    game.leave('a');
    expect(game.snapshot().players.map(p => p.name)).toEqual(['Bob']);
    game.join('c', 'Carol');
    expect(game.players.get('c')!.colour).toBe(a.colour);
  });

  it('runs one shared bot roster until the last human leaves', () => {
    const { game } = arena();
    game.addBots();
    game.addBots();
    expect(game.snapshot().obstacles).toEqual([]);
    expect(game.snapshot().players.filter(p => p.bot)).toHaveLength(7);
    game.leave('a');
    expect(game.players.size).toBe(8);
    game.leave('b');
    expect(game.players.size).toBe(0);
  });

  it('steers bots toward food across a seam, dodges trails and respawns after a crash', () => {
    const { game, a, b } = arena(() => .25);
    a.bot = true;
    a.body = [{ x: SIZE - 20, y: 30 }];
    game.food = [{ x: 90, y: 90 }];
    game.tick();
    expect(a.angle).toBeCloseTo(.3);
    b.body = [{ x: 40, y: 60 }];
    a.cooldown = 0;
    game.tick();
    expect(a.angle).toBeCloseTo(0);
    b.body = [{ ...a.body[0] }];
    game.tick();
    expect(a.alive).toBe(false);
    for (let i = 0; i < 49; i++) game.tick();
    expect(a.alive).toBe(false);
    game.tick();
    expect(a.alive).toBe(true);
    expect(a.score).toBe(0);
  });

  it('publishes food on changes, join and periodic resync', () => {
    const { game } = arena();
    expect(game.broadcastFrame()).toHaveProperty('food');
    expect(game.broadcastFrame()).not.toHaveProperty('food');
    expect(game.snapshot()).toHaveProperty('food');
    game.food = [];
    expect(game.broadcastFrame()).toHaveProperty('food', []);
    for (let i = 1; i < 40; i++) expect(game.broadcastFrame()).not.toHaveProperty('food');
    expect(game.broadcastFrame()).toHaveProperty('food', []);
  });

  it('turns gradually, rejects invalid inputs and bounds the boost cost', () => {
    const { game, a } = arena();
    game.leave('b');
    game.turn('a', NaN, true);
    game.turn('a', 'left', true);
    game.turn('a', 1, 'true');
    expect(a.boosting).toBe(false);
    expect(a.target).toBe(0);
    game.turn('a', 1, true);
    const head = a.body[0];
    game.tick();
    expect(a.angle).toBeCloseTo(.3);
    expect(Math.hypot(delta(a.body[0].x - head.x), delta(a.body[0].y - head.y))).toBeCloseTo(16);
    for (let i = 0; i < 50; i++) game.tick();
    expect(a.angle).toBeCloseTo(1);
    expect(a.boosting).toBe(false);
    expect(a.body.length).toBe(MIN_LENGTH);
  });

  it('grows after eating, scatters earned drops on death and resets on replay', () => {
    const { game, a } = arena();
    const { x, y } = a.body[0];
    game.food = [{ x: x + 8, y }];
    game.tick(); game.tick(); game.tick();
    expect(a.score).toBe(1);
    expect(a.body.length).toBe(START_LENGTH + 2);
    // Low-score death must not multiply points via suicide feeding.
    a.score = 25;
    game.players.get('b')!.body = [{ x: x + 66, y }, { x: x + 58, y }, { x: x + 50, y }];
    game.tick();
    expect(a.alive).toBe(false);
    const drops = game.snapshot().drops;
    expect(drops).toHaveLength(5);
    expect(drops.every(d => d[3] === a.colour)).toBe(true);
    expect(drops[0].slice(1, 3)).toEqual([a.body[0].x, y]);
    expect(drops.at(-1)!.slice(1, 3)).toEqual([a.body.at(-1)!.x, y]);
    expect(game.respawn('a')).toBe(true);
    expect(game.respawn('a')).toBe(false);
    expect(a.alive).toBe(true);
    expect(a.score).toBe(0);
    expect(a.body).toHaveLength(START_LENGTH);
  });

  it('prevents suicide-feeding point multiplication and caps body length while keeping score uncapped', () => {
    const { game, a, b } = arena();
    a.score = 1;
    a.length = 20;
    a.body = Array.from({ length: 20 }, (_, i) => ({ x: 100 - i * 8, y: 100 }));
    b.body = [{ x: 108, y: 100 }];
    b.powers.shield = 50;
    game.tick();
    expect(a.alive).toBe(false);
    expect(b.alive).toBe(true);
    expect(game.snapshot().drops).toHaveLength(1);

    const marathon = new SnakeGame(() => 0.5, 0);
    marathon.join('m', 'Alice');
    const m = marathon.players.get('m')!;
    m.score = 999;
    m.length = MAX_BODY_LENGTH;
    marathon.food = [{ ...m.body[0] }];
    marathon.tick();
    marathon.tick();
    marathon.tick();
    expect(m.score).toBeGreaterThan(999);
    expect(m.length).toBe(MAX_BODY_LENGTH);
    expect(m.body.length).toBeLessThanOrEqual(MAX_BODY_LENGTH);
  });

  function singleDrop() {
    const { game, a, b } = arena();
    a.body = [{ x: 0, y: 100 }];
    b.body = Array.from({ length: 10 }, (_, i) => ({ x: 90 - i * 8, y: 100 }));
    game.tick();
    expect(a.alive).toBe(false);
    expect(b.alive).toBe(true);
    expect(game.snapshot().drops).toEqual([[1, 8, 100, a.colour]]);
    return { game, b };
  }

  it('pulls across the seam and awards five points and ten links once', () => {
    const { game, b } = singleDrop();
    b.body = [{ x: SIZE - 60, y: 100 }];
    game.tick();
    expect(game.broadcastFrame().drops[0][1]).toBe(SIZE - 12);
    expect(b.score).toBe(0);
    game.tick();
    game.tick();
    expect(game.snapshot().drops).toEqual([]);
    expect(b.length).toBe(START_LENGTH + 10);
    game.tick();
    expect(b.score).toBe(5);
  });

  it('awards a contested orb only to the closest living head', () => {
    const { game, b } = singleDrop();
    game.join('c', 'Carol');
    const c = game.players.get('c')!;
    b.body = [{ x: 0, y: 80 }];
    c.body = [{ x: 0, y: 111 }];
    game.tick();
    expect(b.score).toBe(0);
    expect(c.score).toBe(5);
    expect(game.snapshot().drops).toEqual([]);
  });

  it('expires untouched rewards and clears them when the arena empties', () => {
    const { game, b } = singleDrop();
    b.body = [{ x: 0, y: 400 }];
    for (let i = 0; i < 600; i++) game.tick();
    expect(game.snapshot().drops).toEqual([]);
    const next = singleDrop().game;
    next.leave('a');
    next.leave('b');
    expect(next.snapshot().drops).toEqual([]);
  });

  it('draws ordinary food across the seam before scoring it once', () => {
    const { game, a } = arena();
    a.body = [{ x: SIZE - 40, y: 30 }];
    game.food = [{ x: 25, y: 30 }];
    game.tick();
    expect(game.snapshot().movingFood[0][1]).toBe(5);
    expect(a.score).toBe(0);
    game.tick(); game.tick();
    expect(a.score).toBe(1);
    expect(game.snapshot().movingFood).toEqual([]);
  });

  it('extends the pull range and clears temporary powers on respawn', () => {
    const { game, a } = arena();
    a.body = [{ x: 200, y: 100 }];
    game.food = [{ x: 380, y: 100 }];
    game.tick();
    expect(game.snapshot().movingFood).toEqual([]);
    game.pickups = [{ kind: 'magnet', x: 215, y: 100 }, { kind: 'vision', x: 222, y: 100 }];
    game.tick();
    expect(game.snapshot().movingFood[0][1]).toBe(350);
    expect(a.powers.vision).toBeGreaterThan(0);
    a.alive = false;
    game.respawn(a.id);
    expect(a.powers.vision + a.powers.magnet).toBe(0);
  });

  it('protects against a rival trail only while the shield is active', () => {
    const { game, a, b } = arena();
    a.body = [{ x: 10, y: 100 }];
    game.pickups = [{ x: 18, y: 100, kind: 'shield' }];
    game.tick();
    expect(a.powers.shield).toBe(120);
    a.powers.shield = 2;
    b.body = Array.from({ length: 12 }, (_, i) => ({ x: 120 - i * 8, y: 100 }));
    game.tick();
    expect(a.alive).toBe(true);
    game.tick();
    expect(a.alive).toBe(false);
  });

  it.each([1, 2])('matches giant collision reach to the timer with %i ticks left', ticks => {
    const { game, a, b } = arena();
    a.body = [{ x: 10, y: 100 }];
    b.body = [{ x: 10, y: 130 }];
    a.powers.giant = ticks;
    game.tick();
    expect(a.alive).toBe(ticks === 1);
    expect(b.alive).toBe(ticks === 1);
  });

  it('spends length during boost without refunding it on release', () => {
    const { game, a } = arena();
    game.turn(a.id, .6, true);
    game.tick(); game.tick(); game.tick();
    expect(a.body.length).toBe(START_LENGTH - 1);
    game.turn(a.id, .6, false);
    game.tick(); game.tick(); game.tick();
    expect(a.body.length).toBe(START_LENGTH - 1);
  });

  it('shortens the visible tail while previously collected growth is pending', () => {
    const { game, a } = arena();
    a.length += 10;
    game.turn(a.id, 0, true);
    game.tick(); game.tick(); game.tick();
    expect(a.body.length).toBe(START_LENGTH - 1);
    expect(a.length).toBe(START_LENGTH + 9);
  });

  it('grows beyond 160 and reconstructs boosted and turning trails across full frames', () => {
    const { game, a } = arena();
    game.leave('b');
    let previous = game.snapshot().players[0];
    for (let i = 0; i < 215; i++) {
      if (i < 90) game.food = [{ ...a.body[0] }];
      game.turn(a.id, i / 18, i >= 200);
      game.tick();
      const packet = game.broadcastFrame().players[0];
      previous = restoreTrail(packet, previous);
      expect(previous.body).toEqual(game.snapshot().players[0].body);
    }
    expect(previous.body.length).toBeGreaterThan(160);
    expect(radius(previous)).toBeGreaterThan(radius({ length: START_LENGTH }));
  });

  it('validates appearance fields and retains the chosen style after replay', () => {
    const { game } = arena();
    game.join('c', 'Carol', false, 53);
    game.players.get('c')!.alive = false;
    game.respawn('c');
    expect(game.snapshot().players[2]).toMatchObject({ look: 53, colour: suits[53].colour });
    for (const invalid of [-1, suits.length, 3.2, '4', { build: 'fat' }]) expect(styleId(invalid)).toBe(0);
    expect(new Set(suits.map(s => s.name)).size).toBeGreaterThanOrEqual(50);
  });

  it('scales thickness with length and caps independently of length', () => {
    expect([18, 35, 36, 74, 75, 129, 130, 219, 220, 359, 360, 10000].map(length => radius({ length })))
      .toEqual([13, 13, 15, 15, 17, 17, 20, 20, 23, 23, 26, 26]);
    expect(radius({ length: 18, powers: { vision: 0, shield: 0, giant: 10, magnet: 0 } })).toBe(21);
    expect(radius({ length: 500, powers: { vision: 0, shield: 0, giant: 10, magnet: 0 } })).toBe(38);
  });

  it('spawns new snakes well away from existing players and heads', () => {
    const game = new SnakeGame(() => 0.5);
    game.join('a', 'Alice');
    const a = game.players.get('a')!;
    a.body = Array.from({ length: START_LENGTH }, (_, i) => ({ x: 1000 - i * 8, y: 1000 }));
    for (const id of ['b', 'c', 'd']) {
      expect(game.join(id, id.toUpperCase())).toBe(true);
      const spawned = game.players.get(id)!;
      const head = spawned.body[0];
      for (const [otherId, other] of game.players) {
        if (otherId === id) continue;
        const headDist = Math.hypot(delta(head.x - other.body[0].x), delta(head.y - other.body[0].y));
        expect(headDist).toBeGreaterThanOrEqual(SAFE_HEAD_RADIUS);
        for (const part of other.body) {
          const segDist = Math.hypot(delta(head.x - part.x), delta(head.y - part.y));
          expect(segDist).toBeGreaterThanOrEqual(SAFE_SPAWN_RADIUS);
        }
      }
    }
  });

  it('keeps newly spawned snakes intangible to collisions until spawn grace expires', () => {
    const game = new SnakeGame(() => 0.5);
    game.join('a', 'Alice');
    game.join('b', 'Bob');
    expect(game.snapshot().players.every(p => p.spawning === SPAWN_GRACE_TICKS)).toBe(true);

    const a = game.players.get('a')!;
    const b = game.players.get('b')!;
    b.spawning = 0;

    // Place spawning snake overlapping an established snake; neither should die.
    a.body = [{ x: 100, y: 100 }, { x: 92, y: 100 }];
    b.body = [{ x: 100, y: 100 }, { x: 108, y: 100 }];
    game.tick();
    expect(a.alive).toBe(true);
    expect(b.alive).toBe(true);
    expect(a.spawning).toBe(SPAWN_GRACE_TICKS - 1);

    // Let grace expire while safely separated, then verify collision resumes.
    b.body = [{ x: 1000, y: 1000 }];
    for (let i = 0; i < SPAWN_GRACE_TICKS - 1; i++) game.tick();
    expect(a.spawning).toBe(0);
    expect(game.snapshot().players.find(p => p.id === 'a')?.spawning).toBeUndefined();

    a.body = [{ x: 10, y: 10 }];
    b.body = Array.from({ length: 10 }, (_, i) => ({ x: 100 - i * 8, y: 10 }));
    game.tick();
    expect(a.alive).toBe(false);
    expect(b.alive).toBe(true);
  });

  it('wraps on both axes and ignores its own body', () => {
    const { game, a } = arena();
    for (const [angle, x, y, nx, ny] of [
      [0, SIZE - 4, 10, 4, 10], [Math.PI, 4, 10, SIZE - 4, 10],
      [Math.PI / 2, 10, SIZE - 4, 10, 4], [-Math.PI / 2, 10, 4, 10, SIZE - 4],
    ]) {
      a.angle = a.target = angle;
      a.body = [{ x, y }, { x: nx, y: ny }];
      game.tick();
      expect(a.body[0].x).toBeCloseTo(nx);
      expect(a.body[0].y).toBeCloseTo(ny);
      expect(a.alive).toBe(true);
    }
  });

  it('kills only the head striking a rival trail', () => {
    const { game, a, b } = arena();
    a.body = [{ x: 10, y: 10 }];
    b.body = Array.from({ length: 10 }, (_, i) => ({ x: 100 - i * 8, y: 10 }));
    game.tick();
    expect(a.alive).toBe(false);
    expect(b.alive).toBe(true);
  });

  it.each([[100, 140], [SIZE - 20, 20]])('resolves simultaneous head impacts at %i and %i', (x, other) => {
    const { game, a, b } = arena();
    a.body = [{ x, y: 10 }];
    b.body = [{ x: other, y: 10 }];
    b.angle = b.target = Math.PI;
    game.tick();
    expect(a.alive).toBe(false);
    expect(b.alive).toBe(false);
  });
});

describe('snake WebSocket origins', () => {
  it('accepts same-origin and trusted production regions only', async () => {
    const { isAllowedSnakeOrigin } = await import('../src/server/games/snake-origin.ts');
    expect(isAllowedSnakeOrigin('http://localhost:3000', 'localhost:3000')).toBe(true);
    expect(isAllowedSnakeOrigin('https://tools.justanother.engineer', 'other.prisma.build')).toBe(true);
    expect(isAllowedSnakeOrigin('https://evil.example', 'other.prisma.build')).toBe(false);
    expect(isAllowedSnakeOrigin(null, 'localhost:3000')).toBe(false);
  });
});

describe('snake status reporting', () => {
  it('reports human players, bots, and capacity and resets after last human leaves', () => {
    const game = new SnakeGame(() => 0.1);
    expect(game.status(128)).toEqual({ players: 0, bots: 0, capacity: 128 });
    game.join('a', 'Alice');
    game.addBots();
    game.join('b', 'Bob');
    expect(game.status(128)).toEqual({ players: 2, bots: 7, capacity: 128 });
    game.leave('a');
    expect(game.status(128)).toEqual({ players: 1, bots: 7, capacity: 128 });
    game.leave('b');
    expect(game.status(128)).toEqual({ players: 0, bots: 0, capacity: 128 });
  });

  it('serves GET and OPTIONS /api/snake/status with CORS and no-store headers', async () => {
    const { createApp } = await import('../src/server/app.ts');
    const app = createApp({
      getSnakeStatus: () => ({ players: 5, bots: 7, capacity: 128 }),
    });

    const preflight = await app.fetch(new Request('http://localhost:3000/api/snake/status', { method: 'OPTIONS' }));
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-origin')).toBe('*');

    const res = await app.fetch(new Request('http://localhost:3000/api/snake/status'));
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const data = (await res.json()) as { region: string; players: number; bots: number; capacity: number; ts: number };
    expect(data).toMatchObject({ region: 'local', players: 5, bots: 7, capacity: 128 });
    expect(typeof data.ts).toBe('number');

    const rejected = await app.fetch(new Request('http://localhost:3000/api/snake/status', { method: 'POST' }));
    expect(rejected.status).toBe(405);
    expect(rejected.headers.get('allow')).toBe('GET, OPTIONS');
  });
});

describe('snakey arena backgrounds', () => {
  it('defines unique seamless tiles that evenly divide the world size and falls back safely', async () => {
    const { BACKGROUNDS, DEFAULT_BACKGROUND_ID, getBackground } = await import('../src/client/tools/snake-backgrounds.ts');
    expect(BACKGROUNDS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(BACKGROUNDS.map(bg => bg.id)).size).toBe(BACKGROUNDS.length);
    for (const bg of BACKGROUNDS) {
      expect(SIZE % bg.tileWidth).toBe(0);
      expect(SIZE % bg.tileHeight).toBe(0);
    }
    expect(getBackground('hearts').id).toBe('hearts');
    expect(getBackground('missing').id).toBe(DEFAULT_BACKGROUND_ID);
    expect(getBackground(null).id).toBe(DEFAULT_BACKGROUND_ID);
  });
});

describe('snake offline continuation', () => {
  it('preserves score, length, style, and powers when continuing offline with bots', () => {
    const game = new SnakeGame(() => 0.25);
    const ok = game.continueOffline('local-player', {
      name: 'Alice',
      look: 4,
      colour: suits[4].colour,
      score: 42,
      length: 55,
      angle: 0.7,
      powers: { vision: 50, shield: 0, giant: 20, magnet: 0 },
      body: [[120, 120], [112, 120], [104, 120]],
    });
    expect(ok).toBe(true);
    game.addBots();
    const p = game.players.get('local-player')!;
    expect(p.alive).toBe(true);
    expect(p.score).toBe(42);
    expect(p.length).toBe(55);
    expect(p.look).toBe(4);
    expect(p.powers).toEqual({ vision: 50, shield: 0, giant: 20, magnet: 0 });
    expect(game.status(128)).toEqual({ players: 1, bots: 7, capacity: 128 });
  });
});

describe('snake protections', () => {
  it('enforces per-IP concurrent caps, upgrade rate limits, global caps, and cooldowns', async () => {
    const {
      SnakeGuard,
      MAX_CONNECTIONS_PER_IP,
      MAX_UPGRADES_PER_IP_WINDOW,
      MAX_SNAKE_CONNECTIONS,
      UPGRADE_WINDOW_MS,
      RESPAWN_COOLDOWN_MS,
      MIN_MESSAGE_INTERVAL_MS,
    } = await import('../src/server/games/snake-guard.ts');

    let clock = 1_000_000;
    const guard = new SnakeGuard(() => clock);

    // Concurrent per-IP cap.
    for (let i = 0; i < MAX_CONNECTIONS_PER_IP; i++) {
      expect(guard.checkUpgrade('203.0.113.10')).toEqual({ ok: true });
      guard.onOpen('203.0.113.10');
    }
    expect(guard.getIpConnections('203.0.113.10')).toBe(MAX_CONNECTIONS_PER_IP);
    expect(guard.checkUpgrade('203.0.113.10')).toMatchObject({ ok: false, status: 429 });

    // Releasing a slot allows a new connection.
    guard.onClose('203.0.113.10');
    expect(guard.getIpConnections('203.0.113.10')).toBe(MAX_CONNECTIONS_PER_IP - 1);
    expect(guard.checkUpgrade('203.0.113.10')).toEqual({ ok: true });

    // Upgrade rate limit within window.
    const rateIp = '203.0.113.20';
    for (let i = 0; i < MAX_UPGRADES_PER_IP_WINDOW; i++) {
      expect(guard.checkUpgrade(rateIp)).toEqual({ ok: true });
    }
    expect(guard.checkUpgrade(rateIp)).toMatchObject({ ok: false, status: 429 });
    clock += UPGRADE_WINDOW_MS + 1;
    expect(guard.checkUpgrade(rateIp)).toEqual({ ok: true });

    // Unknown IP bypasses per-IP cap but is still bounded by the global cap.
    for (let i = guard.getActiveConnections(); i < MAX_SNAKE_CONNECTIONS; i++) {
      expect(guard.checkUpgrade('unknown')).toEqual({ ok: true });
      guard.onOpen('unknown');
    }
    expect(guard.getActiveConnections()).toBe(MAX_SNAKE_CONNECTIONS);
    expect(guard.checkUpgrade('unknown')).toMatchObject({ ok: false, status: 503 });

    // Cooldown and message pacing helpers.
    const lastRespawn = clock;
    expect(guard.canRespawn(lastRespawn)).toBe(false);
    clock += RESPAWN_COOLDOWN_MS;
    expect(guard.canRespawn(lastRespawn)).toBe(true);

    const lastMsg = clock;
    expect(guard.isMessageAllowed(lastMsg)).toBe(false);
    clock += MIN_MESSAGE_INTERVAL_MS;
    expect(guard.isMessageAllowed(lastMsg)).toBe(true);
  });

  it('drops only one orb when a fresh spawn with zero score dies', () => {
    const { game, a, b } = arena();
    expect(a.score).toBe(0);
    expect(a.body.length).toBe(START_LENGTH);
    const { x, y } = a.body[0];
    b.body = [{ x: x + 28, y }, { x: x + 20, y }, { x: x + 12, y }];
    game.tick();
    expect(a.alive).toBe(false);
    expect(game.snapshot().drops).toHaveLength(1);
  });

  it('caches /api/snake/status for 1 second per region before refreshing', async () => {
    const { createApp } = await import('../src/server/app.ts');
    let clock = 5_000;
    let calls = 0;
    const app = createApp({
      now: () => clock,
      getSnakeStatus: () => ({ players: ++calls, bots: 7, capacity: 128 }),
    });

    const first = (await (await app.fetch(new Request('http://localhost:3000/api/snake/status'))).json()) as { players: number; ts: number };
    expect(first).toMatchObject({ players: 1, bots: 7, capacity: 128, ts: 5_000 });

    clock += 500;
    const second = (await (await app.fetch(new Request('http://localhost:3000/api/snake/status'))).json()) as { players: number; ts: number };
    expect(second).toMatchObject({ players: 1, bots: 7, capacity: 128, ts: 5_000 });
    expect(calls).toBe(1);

    clock += 600;
    const third = (await (await app.fetch(new Request('http://localhost:3000/api/snake/status'))).json()) as { players: number; ts: number };
    expect(third).toMatchObject({ players: 2, bots: 7, capacity: 128, ts: 6_100 });
    expect(calls).toBe(2);
  });

  it('enforces dead and AFK socket timeouts', async () => {
    const {
      SnakeGuard,
      DEAD_SOCKET_TIMEOUT_MS,
      AFK_SOCKET_TIMEOUT_MS,
    } = await import('../src/server/games/snake-guard.ts');

    let clock = 10_000;
    const guard = new SnakeGuard(() => clock);
    expect(guard.isDeadTimedOut(null)).toBe(false);
    const diedAt = clock;
    clock += DEAD_SOCKET_TIMEOUT_MS - 1;
    expect(guard.isDeadTimedOut(diedAt)).toBe(false);
    clock += 1;
    expect(guard.isDeadTimedOut(diedAt)).toBe(true);

    const activeAt = clock;
    clock += AFK_SOCKET_TIMEOUT_MS - 1;
    expect(guard.isAfkTimedOut(activeAt)).toBe(false);
    clock += 1;
    expect(guard.isAfkTimedOut(activeAt)).toBe(true);
  });
});

describe('snake name validation', () => {
  it('accepts single-word alphanumeric names without false-positive profanity blocks', async () => {
    const { validateSnakeName } = await import('../src/shared/snake-name.ts');
    for (const valid of ['Alice', 'Player99', 'Guest1234', 'Class', 'Classic', 'Hello', 'Shell', 'Assassin', 'Reputation', 'Account', 'Flux', 'Nova']) {
      expect(validateSnakeName(valid)).toEqual({ ok: true, name: valid });
    }
  });

  it('rejects spaces, special characters, emojis, empty strings, and overly long names', async () => {
    const { validateSnakeName } = await import('../src/shared/snake-name.ts');
    expect(validateSnakeName('')).toMatchObject({ ok: false, reason: 'empty' });
    expect(validateSnakeName('   ')).toMatchObject({ ok: false, reason: 'empty' });
    for (const bad of ['Alice Bob', 'Alice_1', 'Alice-1', 'Alice!', 'Sn@ke', '🐍', 'a'.repeat(21)]) {
      expect(validateSnakeName(bad)).toMatchObject({ ok: false, reason: 'format' });
    }
  });

  it('rejects profanity including uppercase, leetspeak, elongated forms, and digit padding', async () => {
    const { validateSnakeName } = await import('../src/shared/snake-name.ts');
    for (const bad of ['fuck', 'F0ck99', 'sh1t', 'fuuuuck', 'ass99', 'caralho', 'bitch', 'Shiiiit', 'p0rra', 'f4gg0t', 'cunt123']) {
      expect(validateSnakeName(bad)).toMatchObject({ ok: false, reason: 'profanity' });
    }
  });
});

describe('snake score persistence & leaderboard API', () => {
  it('upserts valid online scores in memory, keeps best score, and ignores bots, zero scores, and bad names', async () => {
    const { MemorySnakeScoreStore } = await import('../src/server/games/snake-scores.ts');
    let clock = 1_000;
    const store = new MemorySnakeScoreStore(() => clock);

    await store.recordRun({ name: 'Alice', score: 0, length: 18 });
    await store.recordRun({ name: 'Flux', score: 99, length: 200, bot: true });
    await store.recordRun({ name: 'bad name', score: 88, length: 150 });
    await store.recordRun({ name: 'fuck123', score: 77, length: 150 });
    expect(await store.getTopScores(10)).toEqual([]);

    await store.recordRun({ name: 'Alice', score: 42, length: 102 });
    clock += 500;
    await store.recordRun({ name: 'alice', score: 20, length: 58 });
    clock += 500;
    await store.recordRun({ name: 'ALICE', score: 75, length: 168 });
    clock += 500;
    await store.recordRun({ name: 'Nova99', score: 120, length: 258 });

    const top = await store.getTopScores(10);
    expect(top).toEqual([
      expect.objectContaining({ name: 'Nova99', score: 120, length: 258, gamesPlayed: 1 }),
      expect.objectContaining({ name: 'ALICE', score: 75, length: 168, gamesPlayed: 3 }),
    ]);
  });

  it('initializes Postgres schema with retry, uses parameterized SQL, and invalidates cache on recordRun', async () => {
    const { createPgSnakeScoreStore } = await import('../src/server/games/snake-scores.ts');
    const calls: string[] = [];
    let transientFailures = 1;
    const clock = 10_000;
    let rows: Record<string, unknown>[] = [];

    const mockSql = async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const query = strings.join('?').trim();
      calls.push(`${query} :: ${JSON.stringify(values)}`);
      if (transientFailures > 0) {
        transientFailures--;
        const err = new Error('upstream database cold start') as Error & { code?: string };
        err.code = 'ECONNREFUSED';
        throw err;
      }
      if (query.startsWith('insert into snake_scores')) {
        rows = [{
          name: values[1],
          best_score: values[2],
          best_length: values[3],
          games_played: 1,
          updated_at: new Date(clock).toISOString(),
        }];
        return [];
      }
      if (query.startsWith('select name')) {
        return rows;
      }
      return [];
    };

    const store = createPgSnakeScoreStore(mockSql, {
      now: () => clock,
      cacheTtlMs: 2_000,
      retryDelayMs: 0,
    });

    await store.recordRun({ name: 'Alice', score: 50, length: 118 });
    const first = await store.getTopScores(5);
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ name: 'Alice', score: 50, length: 118, gamesPlayed: 1 });

    const selectCountBefore = calls.filter(c => c.startsWith('select name')).length;
    await store.getTopScores(5);
    expect(calls.filter(c => c.startsWith('select name')).length).toBe(selectCountBefore);

    await store.recordRun({ name: 'Bob', score: 90, length: 198 });
    const afterWrite = await store.getTopScores(5);
    expect(afterWrite[0]).toMatchObject({ name: 'Bob', score: 90, length: 198 });
    expect(calls.filter(c => c.startsWith('select name')).length).toBe(selectCountBefore + 1);
  });

  it('serves read-only GET and OPTIONS /api/snake/leaderboard and rejects POST with 405', async () => {
    const { createApp } = await import('../src/server/app.ts');
    const app = createApp({
      now: () => 12_345,
      getSnakeLeaderboard: async (limit) => [
        { name: 'Nova99', score: 120, length: 258, gamesPlayed: limit, updatedAt: '2026-12-28T00:00:00.000Z' },
      ],
    });

    const preflight = await app.fetch(new Request('http://localhost:3000/api/snake/leaderboard', { method: 'OPTIONS' }));
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-origin')).toBe('*');

    const res = await app.fetch(new Request('http://localhost:3000/api/snake/leaderboard?limit=5'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({
      region: 'local',
      entries: [{ name: 'Nova99', score: 120, length: 258, gamesPlayed: 5, updatedAt: '2026-12-28T00:00:00.000Z' }],
      ts: 12_345,
    });

    const postRes = await app.fetch(new Request('http://localhost:3000/api/snake/leaderboard', { method: 'POST' }));
    expect(postRes.status).toBe(405);
    expect(postRes.headers.get('allow')).toBe('GET, OPTIONS');
  });

  it('enforces MIN_PERSIST_SCORE, prunes to maxRows, and deduplicates concurrent leaderboard reads', async () => {
    const { MemorySnakeScoreStore, createPgSnakeScoreStore, MIN_PERSIST_SCORE } = await import('../src/server/games/snake-scores.ts');
    expect(MIN_PERSIST_SCORE).toBe(5);

    let clock = 1_000;
    const mem = new MemorySnakeScoreStore(() => clock, 2);
    await mem.recordRun({ name: 'Tiny', score: 4, length: 26 });
    expect(await mem.getTopScores(10)).toEqual([]);

    await mem.recordRun({ name: 'Five', score: 5, length: 28 });
    clock += 100;
    await mem.recordRun({ name: 'Ten', score: 10, length: 38 });
    clock += 100;
    await mem.recordRun({ name: 'Twenty', score: 20, length: 58 });
    expect((await mem.getTopScores(10)).map(e => e.name)).toEqual(['Twenty', 'Ten']);

    const calls: string[] = [];
    let resolveSelect: ((rows: Record<string, unknown>[]) => void) | undefined;
    const mockSql = async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const query = strings.join('?').trim().replace(/\s+/g, ' ');
      calls.push(`${query} :: ${JSON.stringify(values)}`);
      if (query.startsWith('select name')) {
        return await new Promise<Record<string, unknown>[]>((resolve) => {
          resolveSelect = resolve;
        });
      }
      return [];
    };

    const pg = createPgSnakeScoreStore(mockSql, {
      now: () => clock,
      cacheTtlMs: 2_000,
      retryDelayMs: 0,
      maxRows: 3,
      pruneEveryWrites: 1,
    });

    await pg.recordRun({ name: 'TooLow', score: 4, length: 26 });
    expect(calls.filter(c => c.startsWith('insert into snake_scores'))).toHaveLength(0);

    await pg.recordRun({ name: 'Valid', score: 5, length: 28 });
    expect(calls.filter(c => c.startsWith('insert into snake_scores'))).toHaveLength(1);
    expect(calls.some(c => c.startsWith('delete from snake_scores'))).toBe(true);

    const p1 = pg.getTopScores(5);
    const p2 = pg.getTopScores(3);
    await Promise.resolve();
    await Promise.resolve();
    expect(calls.filter(c => c.startsWith('select name'))).toHaveLength(1);
    resolveSelect?.([
      { name: 'Valid', best_score: 5, best_length: 28, games_played: 1, updated_at: new Date(clock).toISOString() },
    ]);
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toHaveLength(1);
    expect(r2).toHaveLength(1);
    expect(r1[0]).toMatchObject({ name: 'Valid', score: 5 });
  });
});

describe('snake guard reservation, metrics, and toroidal spatial hash', () => {
  it('atomically reserves and releases upgrade slots without calling onOpen', async () => {
    const { SnakeGuard, MAX_CONNECTIONS_PER_IP } = await import('../src/server/games/snake-guard.ts');
    const guard = new SnakeGuard(() => 1_000);

    for (let i = 0; i < MAX_CONNECTIONS_PER_IP; i++) {
      expect(guard.reserveUpgrade('203.0.113.7')).toEqual({ ok: true });
    }
    expect(guard.getActiveConnections()).toBe(MAX_CONNECTIONS_PER_IP);
    expect(guard.getIpConnections('203.0.113.7')).toBe(MAX_CONNECTIONS_PER_IP);

    expect(guard.reserveUpgrade('203.0.113.7')).toMatchObject({ ok: false, status: 429 });

    guard.releaseConnection('203.0.113.7');
    expect(guard.getActiveConnections()).toBe(MAX_CONNECTIONS_PER_IP - 1);
    expect(guard.reserveUpgrade('203.0.113.7')).toEqual({ ok: true });
  });

  it('tracks tick timings, throttles slow tick warnings, and counts WS/DB events', async () => {
    const { SnakeMetrics } = await import('../src/server/games/snake-metrics.ts');
    let clock = 0;
    const metrics = new SnakeMetrics(() => clock);

    expect(metrics.recordTick(10)).toBe(false);
    expect(metrics.recordTick(30)).toBe(false);
    expect(metrics.recordTick(50)).toBe(true);
    clock = 5_000;
    expect(metrics.recordTick(60)).toBe(false);
    clock = 10_000;
    expect(metrics.recordTick(45)).toBe(true);

    metrics.recordWsRejectedOrigin();
    metrics.recordWsRejectedRateLimit();
    metrics.recordWsRejectedCapacity();
    metrics.recordWsTimeoutDead();
    metrics.recordWsTimeoutAfk();
    metrics.recordDbWriteOk();
    metrics.recordDbWriteFailed();
    metrics.recordDbReadFailed();

    const snap = metrics.snapshot();
    expect(snap.ticksTotal).toBe(5);
    expect(snap.maxTickMs).toBe(60);
    expect(snap.slowTicks).toBe(4);
    expect(snap.avgTickMs).toBeGreaterThan(0);
    expect(snap.wsRejectedOrigin).toBe(1);
    expect(snap.wsRejectedRateLimit).toBe(1);
    expect(snap.wsRejectedCapacity).toBe(1);
    expect(snap.wsTimeoutDead).toBe(1);
    expect(snap.wsTimeoutAfk).toBe(1);
    expect(snap.dbWritesOk).toBe(1);
    expect(snap.dbWritesFailed).toBe(1);
    expect(snap.dbReadsFailed).toBe(1);
  });

  it('detects collisions across the toroidal wrap seam and honors Giant radius', () => {
    const { game, a, b } = arena();
    a.spawning = 0;
    b.spawning = 0;
    a.angle = 0;
    a.target = 0;
    b.angle = Math.PI;
    b.target = Math.PI;
    a.body = [{ x: SIZE - 4, y: 100 }];
    b.body = [{ x: 4, y: 100 }];
    game.tick();
    expect(a.alive).toBe(false);
    expect(b.alive).toBe(false);

    const second = arena();
    second.a.spawning = 0;
    second.b.spawning = 0;
    second.a.powers.giant = 100;
    second.a.angle = Math.PI / 2;
    second.a.target = Math.PI / 2;
    second.b.angle = -Math.PI / 2;
    second.b.target = -Math.PI / 2;
    second.a.body = [{ x: 500, y: 500 }];
    second.b.body = [{ x: 528, y: 500 }];
    second.game.tick();
    expect(second.a.alive).toBe(false);
    expect(second.b.alive).toBe(false);
  });
});




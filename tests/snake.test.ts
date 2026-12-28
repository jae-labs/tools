import { describe, expect, it } from 'vitest';
import { SnakeGame } from '../src/server/games/snake.ts';
import { SIZE, START_LENGTH, MIN_LENGTH, delta } from '../src/shared/snake.ts';

function arena() {
  const game = new SnakeGame(() => .5);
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
    const points = [...a.body, ...b.body, ...game.food, ...game.obstacles];
    expect(new Set(points.map(p => JSON.stringify(p))).size).toBe(START_LENGTH * 2 + game.food.length + game.obstacles.length);
    game.leave('a');
    expect(game.snapshot().players.map(p => p.name)).toEqual(['Bob']);
    game.join('c', 'Carol');
    expect(game.players.get('c')!.colour).toBe(a.colour);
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
    game.obstacles = [];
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

  it('grows after eating, scatters food on death and resets on replay', () => {
    const { game, a } = arena();
    const { x, y } = a.body[0];
    game.food = [{ x: x + 8, y }];
    game.tick(); game.tick(); game.tick();
    expect(a.score).toBe(1);
    expect(a.body.length).toBe(START_LENGTH + 2);
    game.obstacles = [{ x: x + 68, y }];
    game.tick();
    expect(a.alive).toBe(false);
    expect(game.food.length).toBeGreaterThan(1);
    game.respawn('a');
    expect(a.alive).toBe(true);
    expect(a.score).toBe(0);
    expect(a.body).toHaveLength(START_LENGTH);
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

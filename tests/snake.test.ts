import { describe, expect, it } from 'vitest';
import { SnakeGame, SNAKE_SIZE } from '../src/server/games/snake.ts';

describe('multiplayer snake', () => {
  it('keeps players in the same game and removes disconnected players', () => {
    const game = new SnakeGame(() => 0.5);
    expect(game.join('one', 'Alice')).toBe(true);
    expect(game.join('two', 'Bob')).toBe(true);
    expect(game.snapshot().players.map(p => p.name)).toEqual(['Alice', 'Bob']);
    game.leave('one');
    expect(game.snapshot().players.map(p => p.name)).toEqual(['Bob']);
  });
  it('spawns visible snakes without overlapping food or other players', () => {
    const game = new SnakeGame(() => 0.5);
    expect(game.join('one', 'Alice')).toBe(true);
    expect(game.join('two', 'Bob')).toBe(true);
    const players = [...game.players.values()];
    const positions = players.flatMap(player => player.body.map(point => `${point.x},${point.y}`));
    expect(players.every(player => player.body.length === 4)).toBe(true);
    expect(new Set(positions).size).toBe(8);
    expect(game.food.every(point => !positions.includes(`${point.x},${point.y}`))).toBe(true);
  });
  it('grows when eating and respawns after a collision', () => {
    const game = new SnakeGame(() => 0.5);
    game.join('one', 'Alice');
    const player = game.players.get('one')!;
    player.body = [{ x: 2, y: 2 }];
    game.food = [{ x: 3, y: 2 }]; game.obstacles = [];
    game.tick();
    expect(player.score).toBe(1);
    expect(player.body).toHaveLength(2);
    game.obstacles = [{ x: 4, y: 2 }];
    game.tick();
    expect(player.alive).toBe(false);
    game.respawn('one');
    expect(player.alive).toBe(true);
    expect(player.score).toBe(0);
  });
  it('wraps in every direction and ignores its own body', () => {
    const game = new SnakeGame(() => 0.5);
    game.join('one', 'Alice'); game.obstacles = [];
    const player = game.players.get('one')!;
    const cases = [
      { direction: 'right' as const, from: { x: SNAKE_SIZE - 1, y: 10 }, to: { x: 0, y: 10 } },
      { direction: 'left' as const, from: { x: 0, y: 10 }, to: { x: SNAKE_SIZE - 1, y: 10 } },
      { direction: 'up' as const, from: { x: 10, y: 0 }, to: { x: 10, y: SNAKE_SIZE - 1 } },
      { direction: 'down' as const, from: { x: 10, y: SNAKE_SIZE - 1 }, to: { x: 10, y: 0 } },
    ];
    for (const { direction, from, to } of cases) {
      player.body = [from]; player.direction = direction; player.next = direction; game.food = [];
      game.tick(); expect(player.body[0]).toEqual(to); expect(player.alive).toBe(true);
    }
    player.body = [{ x: 2, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 2 }, { x: 4, y: 2 }];
    player.direction = 'right'; player.next = 'right'; game.food = [];
    game.tick(); expect(player.alive).toBe(true);
  });
  it('kills only the snake whose head hits another snake', () => {
    const game = new SnakeGame(() => 0.5);
    game.join('one', 'Alice'); game.join('two', 'Bob'); game.obstacles = []; game.food = [];
    const a = game.players.get('one')!, b = game.players.get('two')!;
    a.body = [{ x: 4, y: 3 }]; a.direction = 'right'; a.next = 'right';
    b.body = [{ x: 7, y: 3 }, { x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }, { x: 5, y: 3 }, { x: 5, y: 2 }];
    b.direction = 'right'; b.next = 'right';
    game.tick(); expect(a.alive).toBe(false); expect(b.alive).toBe(true);
  });
  it('places obstacles away from food and spawns, and reuses an available colour', () => {
    const game = new SnakeGame(() => 0.5);
    expect(game.obstacles.length).toBeGreaterThan(0);
    const blocked = new Set(game.obstacles.map(p => `${p.x},${p.y}`));
    expect(game.food.every(p => !blocked.has(`${p.x},${p.y}`))).toBe(true);
    game.join('one', 'Alice'); game.join('two', 'Bob');
    const alice = game.players.get('one')!, bob = game.players.get('two')!;
    expect(alice.colour).not.toBe(bob.colour);
    expect([...alice.body, ...bob.body].every(p => !blocked.has(`${p.x},${p.y}`))).toBe(true);
    const released = alice.colour; game.leave('one'); game.join('three', 'Carol');
    expect(game.players.get('three')!.colour).toBe(released);
  });
  it('resolves a simultaneous head swap as a collision', () => {
    const game = new SnakeGame(() => 0.5);
    game.join('one', 'Alice'); game.join('two', 'Bob'); game.obstacles = []; game.food = [];
    const a = game.players.get('one')!, b = game.players.get('two')!;
    a.body = [{ x: 2, y: 2 }]; a.direction = 'right'; a.next = 'right';
    b.body = [{ x: 3, y: 2 }]; b.direction = 'left'; b.next = 'left';
    game.tick(); expect(a.alive).toBe(false); expect(b.alive).toBe(false);
    a.alive = true; b.alive = true;
    a.body = [{ x: SNAKE_SIZE - 1, y: 2 }]; b.body = [{ x: 0, y: 2 }];
    game.tick(); expect(a.alive).toBe(false); expect(b.alive).toBe(false);
  });
  it('rejects reverse and invalid moves and resolves simultaneous head collisions', () => {
    const game = new SnakeGame(() => 0.5);
    game.join('one', 'Alice'); game.join('two', 'Bob');
    const a = game.players.get('one')!; const b = game.players.get('two')!;
    a.body = [{ x: 2, y: 2 }]; b.body = [{ x: 4, y: 2 }]; b.direction = 'left'; b.next = 'left';
    game.food = [];
    game.turn('one', 'left'); game.turn('one', 'toString');
    game.tick();
    expect(a.alive).toBe(false); expect(b.alive).toBe(false);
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

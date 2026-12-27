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
  it('grows when eating and dies on a wall', () => {
    const game = new SnakeGame(() => 0.5);
    game.join('one', 'Alice');
    const player = game.players.get('one')!;
    player.body = [{ x: 2, y: 2 }];
    game.food = [{ x: 3, y: 2 }];
    game.tick();
    expect(player.score).toBe(1);
    expect(player.body).toHaveLength(2);
    player.body = [{ x: SNAKE_SIZE - 1, y: 2 }];
    game.tick();
    expect(player.alive).toBe(false);
    game.respawn('one');
    expect(player.alive).toBe(true);
    expect(player.score).toBe(0);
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

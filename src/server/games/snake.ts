export const SNAKE_SIZE = 48;
const FOOD_COUNT = 32;
const COLOURS = ['#00ffff', '#f3eb2c', '#ff4fa3', '#a78bfa', '#4ade80', '#fb923c'];
type Point = { x: number; y: number };
type Direction = 'up' | 'down' | 'left' | 'right';
type Player = { id: string; name: string; colour: string; body: Point[]; direction: Direction; next: Direction; score: number; alive: boolean };
const vectors: Record<Direction, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const key = (p: Point) => `${p.x},${p.y}`;

export class SnakeGame {
  players = new Map<string, Player>();
  food: Point[] = [];
  constructor(private random: () => number = Math.random) { this.refill(); }
  private free(): Point | null {
    const occupied = new Set([...this.players.values()].filter(p => p.alive).flatMap(p => p.body.map(key)).concat(this.food.map(key)));
    const start = Math.floor(this.random() * SNAKE_SIZE * SNAKE_SIZE);
    for (let i = 0; i < SNAKE_SIZE * SNAKE_SIZE; i++) {
      const n = (start + i) % (SNAKE_SIZE * SNAKE_SIZE);
      const p = { x: n % SNAKE_SIZE, y: Math.floor(n / SNAKE_SIZE) };
      if (!occupied.has(key(p))) return p;
    }
    return null;
  }
  private spawn(): Point[] | null {
    const occupied = new Set([...this.players.values()].filter(p => p.alive).flatMap(p => p.body.map(key)).concat(this.food.map(key)));
    const total = SNAKE_SIZE * SNAKE_SIZE;
    const start = Math.floor(this.random() * total);
    for (let i = 0; i < total; i++) {
      const n = (start + i) % total;
      const x = n % SNAKE_SIZE;
      const y = Math.floor(n / SNAKE_SIZE);
      if (x < 3 || x >= SNAKE_SIZE - 7) continue;
      const body = Array.from({ length: 4 }, (_, segment) => ({ x: x - segment, y }));
      if (body.every(point => !occupied.has(key(point))) && !occupied.has(key({ x: x + 1, y }))) return body;
    }
    return null;
  }
  private refill() { while (this.food.length < FOOD_COUNT) { const p = this.free(); if (!p) break; this.food.push(p); } }
  join(id: string, name: string): boolean {
    if (this.players.has(id)) return false;
    const body = this.spawn(); if (!body) return false;
    this.players.set(id, { id, name, colour: COLOURS[this.players.size % COLOURS.length], body, direction: 'right', next: 'right', score: 0, alive: true });
    return true;
  }
  leave(id: string) { this.players.delete(id); }
  turn(id: string, direction: unknown) {
    const p = this.players.get(id);
    if (!p || !p.alive || typeof direction !== 'string' || !Object.hasOwn(vectors, direction)) return;
    const d = direction as Direction; const current = vectors[p.direction]; const next = vectors[d];
    if (current.x + next.x !== 0 || current.y + next.y !== 0) p.next = d;
  }
  respawn(id: string) { const p = this.players.get(id); if (!p || p.alive) return; const body = this.spawn(); if (!body) return; p.body = body; p.direction = 'right'; p.next = 'right'; p.score = 0; p.alive = true; }
  tick() {
    const live = [...this.players.values()].filter(p => p.alive);
    const moves = new Map<string, Point>();
    for (const p of live) { p.direction = p.next; const v = vectors[p.direction]; const h = p.body[0]; moves.set(p.id, { x: h.x + v.x, y: h.y + v.y }); }
    const foodSet = new Set(this.food.map(key));
    const occupied = new Set<string>();
    for (const p of live) { const growing = foodSet.has(key(moves.get(p.id)!)); for (const segment of p.body.slice(0, growing ? undefined : -1)) occupied.add(key(segment)); }
    const heads = new Map<string, number>();
    for (const p of live) { const k = key(moves.get(p.id)!); heads.set(k, (heads.get(k) ?? 0) + 1); }
    for (const p of live) {
      const head = moves.get(p.id)!; const k = key(head);
      if (head.x < 0 || head.y < 0 || head.x >= SNAKE_SIZE || head.y >= SNAKE_SIZE || occupied.has(k) || heads.get(k)! > 1) { p.alive = false; continue; }
      p.body.unshift(head);
      if (foodSet.has(k)) { p.score++; this.food = this.food.filter(f => key(f) !== k); } else p.body.pop();
    }
    this.refill();
  }
  snapshot() { return { type: 'state', size: SNAKE_SIZE, food: this.food, players: [...this.players.values()].map(({ next: _next, direction: _direction, ...player }) => player) }; }
}

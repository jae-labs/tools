export const SNAKE_SIZE = 48;
const FOOD_COUNT = 32;
const COLOURS = ['#00ffff', '#ff4fa3', '#a78bfa', '#4ade80', '#fb923c', '#60a5fa', '#f472b6', '#c084fc', '#f87171', '#2dd4bf', '#fb7185', '#a3e635'];
const OBSTACLE_ANCHORS = [
  { x: 8, y: 8 }, { x: 20, y: 6 }, { x: 34, y: 9 }, { x: 12, y: 22 },
  { x: 28, y: 22 }, { x: 6, y: 36 }, { x: 22, y: 36 }, { x: 37, y: 36 },
];
type Point = { x: number; y: number };
type Direction = 'up' | 'down' | 'left' | 'right';
type Player = { id: string; name: string; colour: string; body: Point[]; direction: Direction; next: Direction; score: number; alive: boolean };
const vectors: Record<Direction, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const key = (p: Point) => `${p.x},${p.y}`;

export class SnakeGame {
  players = new Map<string, Player>();
  food: Point[] = [];
  obstacles: Point[] = OBSTACLE_ANCHORS.flatMap(({ x, y }) => [
    { x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 },
  ]);
  constructor(private random: () => number = Math.random) { this.refill(); }
  private occupied(): Set<string> {
    return new Set([...this.players.values()].filter(p => p.alive).flatMap(p => p.body.map(key)).concat(this.food.map(key), this.obstacles.map(key)));
  }
  private free(): Point | null {
    const occupied = this.occupied();
    const start = Math.floor(this.random() * SNAKE_SIZE * SNAKE_SIZE);
    for (let i = 0; i < SNAKE_SIZE * SNAKE_SIZE; i++) {
      const n = (start + i) % (SNAKE_SIZE * SNAKE_SIZE);
      const p = { x: n % SNAKE_SIZE, y: Math.floor(n / SNAKE_SIZE) };
      if (!occupied.has(key(p))) return p;
    }
    return null;
  }
  private spawn(): Point[] | null {
    const occupied = this.occupied();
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
    const used = new Set([...this.players.values()].map(player => player.colour));
    const colour = COLOURS.find(candidate => !used.has(candidate)) ?? COLOURS[this.players.size % COLOURS.length];
    this.players.set(id, { id, name, colour, body, direction: 'right', next: 'right', score: 0, alive: true });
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
    for (const p of live) {
      p.direction = p.next;
      const v = vectors[p.direction]; const h = p.body[0];
      moves.set(p.id, { x: (h.x + v.x + SNAKE_SIZE) % SNAKE_SIZE, y: (h.y + v.y + SNAKE_SIZE) % SNAKE_SIZE });
    }
    const foodSet = new Set(this.food.map(key));
    const obstacles = new Set(this.obstacles.map(key));
    const occupied = new Map<string, Set<string>>();
    for (const p of live) {
      const growing = foodSet.has(key(moves.get(p.id)!));
      for (const segment of p.body.slice(0, growing ? undefined : -1)) {
        const k = key(segment); const owners = occupied.get(k) ?? new Set<string>();
        owners.add(p.id); occupied.set(k, owners);
      }
    }
    const heads = new Map<string, number>();
    for (const p of live) { const k = key(moves.get(p.id)!); heads.set(k, (heads.get(k) ?? 0) + 1); }
    const swaps = new Set<string>();
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        if (key(moves.get(a.id)!) === key(b.body[0]) && key(moves.get(b.id)!) === key(a.body[0])) { swaps.add(a.id); swaps.add(b.id); }
      }
    }
    for (const p of live) {
      const head = moves.get(p.id)!; const k = key(head);
      const hitOther = [...(occupied.get(k) ?? [])].some(owner => owner !== p.id);
      if (obstacles.has(k) || hitOther || heads.get(k)! > 1 || swaps.has(p.id)) { p.alive = false; continue; }
      p.body.unshift(head);
      if (foodSet.has(k)) { p.score++; this.food = this.food.filter(f => key(f) !== k); } else p.body.pop();
    }
    this.refill();
  }
  snapshot() { return { type: 'state', size: SNAKE_SIZE, food: this.food, obstacles: this.obstacles, players: [...this.players.values()].map(({ next: _next, direction: _direction, ...player }) => player) }; }
}

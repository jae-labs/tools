import { SIZE, RADIUS, ROCK, START_LENGTH, MIN_LENGTH, delta, wrap, type GameState, type Point, type Position } from '../../shared/snake.ts';

const STEP = 8;
const FOOD_COUNT = 460;
const MAX_LENGTH = 160;
const COLOURS = ['#00ffff', '#ff4fa3', '#a78bfa', '#4ade80', '#fb923c', '#60a5fa', '#f472b6', '#c084fc', '#f87171', '#2dd4bf', '#fb7185', '#a3e635'];
type Player = {
  id: string; name: string; colour: string; body: Point[]; score: number; alive: boolean;
  angle: number; target: number; boosting: boolean; boostTicks: number; length: number;
};
const near = (a: Point, b: Point, radius: number) =>
  delta(a.x - b.x) ** 2 + delta(a.y - b.y) ** 2 <= radius ** 2;
const pack = ({ x, y }: Point): Position => [Math.round(x), Math.round(y)];

export class SnakeGame {
  players = new Map<string, Player>();
  food: Point[] = [];
  obstacles = [[8,8],[20,6],[34,9],[12,22],[28,22],[6,36],[22,36],[37,36]]
    .map(([x, y]) => ({ x: x * 60, y: y * 60 }));

  constructor(private random: () => number = Math.random) { this.refill(); }

  private blocked(point: Point) {
    return this.obstacles.some(rock => near(rock, point, ROCK + RADIUS));
  }

  private refill() {
    // Limit attempts even when the random source repeats.
    for (let i = 0; i < FOOD_COUNT * 2 && this.food.length < FOOD_COUNT; i++) {
      const point = { x: this.random() * SIZE, y: this.random() * SIZE };
      if (!this.blocked(point) && !this.food.some(f => near(f, point, 12))) this.food.push(point);
    }
  }

  private spawn() {
    const start = Math.floor(this.random() * 900);
    const live = [...this.players.values()].filter(p => p.alive);
    for (let i = 0; i < 900; i++) {
      const index = (start + i * 137) % 900;
      const x = index % 30 * 96, y = Math.floor(index / 30) * 96;
      // Clear the entire starting trail plus a second of forward travel.
      const inLane = (point: Point) => Math.abs(delta(point.y - y)) < 60 && Math.abs(delta(point.x - x)) < 220;
      if (this.obstacles.some(inLane) || live.some(p => p.body.some(inLane))) continue;
      const body = Array.from({ length: START_LENGTH }, (_, j) => ({ x: wrap(x - STEP * j), y }));
      this.food = this.food.filter(f => !body.some(part => near(part, f, RADIUS + 5)));
      return { body, angle: 0, target: 0, length: START_LENGTH, alive: true, score: 0, boosting: false, boostTicks: 0 };
    }
  }

  join(id: string, name: string): boolean {
    if (this.players.has(id)) return false;
    const spawn = this.spawn();
    if (!spawn) return false;
    const used = new Set([...this.players.values()].map(player => player.colour));
    const colour = COLOURS.find(candidate => !used.has(candidate)) ?? COLOURS[this.players.size % COLOURS.length];
    this.players.set(id, { id, name, colour, ...spawn });
    return true;
  }

  leave(id: string) { this.players.delete(id); }

  turn(id: string, angle: unknown, boost: unknown) {
    const p = this.players.get(id);
    if (!p?.alive || typeof angle !== 'number' || !Number.isFinite(angle) || typeof boost !== 'boolean') return;
    p.target = angle;
    p.boosting = boost && p.length > MIN_LENGTH;
  }

  respawn(id: string) {
    const p = this.players.get(id);
    if (p && !p.alive) Object.assign(p, this.spawn());
  }

  tick() {
    const live = [...this.players.values()].filter(p => p.alive);
    for (const p of live) {
      const diff = p.target - p.angle;
      p.angle += Math.max(-0.3, Math.min(0.3, Math.atan2(Math.sin(diff), Math.cos(diff))));
      for (let i = 0; i < (p.boosting ? 2 : 1); i++) {
        const head = p.body[0];
        p.body.unshift({ x: wrap(head.x + STEP * Math.cos(p.angle)), y: wrap(head.y + STEP * Math.sin(p.angle)) });
      }
      if (p.boosting && ++p.boostTicks >= 5) {
        p.boostTicks = 0;
        p.length--;
        if (p.length <= MIN_LENGTH) p.boosting = false;
      }
      if (p.body.length > p.length) p.body.length = p.length;
    }
    // Resolve every impact against the same frame before scattering food.
    for (const p of live) {
      const head = p.body[0];
      p.alive = !this.blocked(head) && !live.some(other =>
        other !== p && other.body.some(part => near(head, part, RADIUS * 2)));
    }
    for (const p of live) {
      if (!p.alive) continue;
      this.food = this.food.filter(f => {
        if (!near(f, p.body[0], RADIUS + 6)) return true;
        p.score++;
        p.length = Math.min(MAX_LENGTH, p.length + 2);
        return false;
      });
    }
    for (const p of live) {
      if (p.alive) continue;
      for (let i = 0; i < p.body.length && this.food.length < FOOD_COUNT * 2; i += 2) {
        const part = p.body[i];
        const drop = { x: wrap(part.x + this.random() * 44 - 22), y: wrap(part.y + this.random() * 44 - 22) };
        if (!this.blocked(drop)) this.food.push(drop);
      }
    }
    this.refill();
  }

  private lastFood = '';
  private frames = 0;

  // New sockets receive a full snapshot on join. Periodic full frames also
  // resynchronise clients after a dropped broadcast under backpressure.
  broadcastFrame() {
    const { food, ...moving } = this.snapshot();
    const packed = JSON.stringify(food);
    if (++this.frames < 40 && packed === this.lastFood) return moving;
    this.lastFood = packed;
    this.frames = 0;
    return { ...moving, food };
  }

  snapshot(): GameState {
    return { type: 'state', food: this.food.map(pack), obstacles: this.obstacles.map(pack),
      players: [...this.players.values()].map(({ id, name, colour, alive, score, angle, boosting, body }) =>
        ({ id, name, colour, alive, score, angle, boosting, body: alive ? body.map(pack) : [pack(body[0])] })) };
  }
}

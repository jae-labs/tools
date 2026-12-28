import { DROP_VALUE, TICK_MS, SIZE, RADIUS, START_LENGTH, MIN_LENGTH, delta, wrap, type GameState, type Point, type Position } from '../../shared/snake.ts';

const STEP = 8;
const FOOD_COUNT = 460;
const MAX_LENGTH = 160;
const MAGNET_RADIUS = 88;
const MAX_DROPS = 460;
const DROP_TICKS = 30_000 / TICK_MS;
type Drop = Point & { id: number; colour: string; remaining: number };
const COLOURS = ['#fff35b', '#00ffff', '#ff4fa3', '#a78bfa', '#4ade80', '#fb923c', '#60a5fa', '#f472b6', '#c084fc', '#f87171', '#2dd4bf', '#fb7185', '#a3e635'];
type Player = {
  bot: boolean; cooldown: number; id: string; name: string; colour: string; body: Point[]; score: number; alive: boolean;
  angle: number; target: number; boosting: boolean; boostTicks: number; length: number;
};
const near = (a: Point, b: Point, radius: number) =>
  delta(a.x - b.x) ** 2 + delta(a.y - b.y) ** 2 <= radius ** 2;
const pack = ({ x, y }: Point): Position => [Math.round(x), Math.round(y)];

export class SnakeGame {
  players = new Map<string, Player>();
  food: Point[] = [];
  private drops: Drop[] = [];
  private nextDrop = 0;
  constructor(private random: () => number = Math.random) { this.refill(); }

  private refill() {
    // Limit attempts even when the random source repeats.
    for (let i = 0; i < FOOD_COUNT * 2 && this.food.length < FOOD_COUNT; i++) {
      const point = { x: this.random() * SIZE, y: this.random() * SIZE };
      if (!this.food.some(f => near(f, point, 12))) this.food.push(point);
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
      if (live.some(p => p.body.some(inLane))) continue;
      const body = Array.from({ length: START_LENGTH }, (_, j) => ({ x: wrap(x - STEP * j), y }));
      this.food = this.food.filter(f => !body.some(part => near(part, f, RADIUS + 5)));
      return { body, angle: 0, target: 0, length: START_LENGTH, alive: true, score: 0, boosting: false, boostTicks: 0 };
    }
  }

  join(id: string, name: string, bot = false): boolean {
    if (this.players.has(id)) return false;
    const spawn = this.spawn();
    if (!spawn) return false;
    const used = new Set([...this.players.values()].map(player => player.colour));
    const colour = COLOURS.find(candidate => !used.has(candidate)) ?? COLOURS[this.players.size % COLOURS.length];
    this.players.set(id, { id, name, colour, bot, cooldown: 0, ...spawn });
    return true;
  }

  addBots() {
    for (const name of ['Flux', 'Nova', 'Pixel', 'Orbit', 'Echo', 'Prism', 'Volt']) {
      this.join('bot-' + name, name, true);
    }
  }

  leave(id: string) {
    this.players.delete(id);
    // Let the socket host stop its timer when the last human leaves.
    if (![...this.players.values()].some(p => !p.bot)) {
      this.players.clear();
      this.drops = [];
    }
  }

  private steerBot(p: Player, live: Player[]) {
    // Give each rival a reaction delay between steering decisions.
    if (p.cooldown > 0) { p.cooldown--; return; }
    p.cooldown = 5 + Math.floor(this.random() * 5);
    const head = p.body[0];
    const dx = Math.cos(p.angle), dy = Math.sin(p.angle);
    let best = Infinity, target = p.angle;
    for (const food of this.food) {
      const x = delta(food.x - head.x), y = delta(food.y - head.y);
      const distance = Math.hypot(x, y);
      // Prefer reachable food ahead over tight circles around missed orbs.
      const cost = distance - .55 * (x * dx + y * dy) + (distance < 55 && x * dx + y * dy < 35 ? 120 : 0);
      if (cost < best) { best = cost; target = Math.atan2(y, x); }
    }
    // Wander between feeding runs so bots leave nearby orbs for players.
    if (this.random() > .35) target = p.angle + (this.random() - .5) * 1.8;
    let danger = 130;
    for (const other of live) {
      if (other === p) continue;
      for (const part of other.body) {
        const x = delta(part.x - head.x), y = delta(part.y - head.y);
        const ahead = x * dx + y * dy;
        const side = y * dx - x * dy;
        if (ahead <= 0 || ahead >= danger || Math.abs(side) > RADIUS * 3) continue;
        danger = ahead;
        target = p.angle + (side < 0 ? 1.3 : -1.3);
      }
    }
    this.turn(p.id, target, danger === 130 && p.length > 32 && best > 60 && Math.cos(target - p.angle) > .95);
  }

  turn(id: string, angle: unknown, boost: unknown) {
    const p = this.players.get(id);
    if (!p?.alive || typeof angle !== 'number' || !Number.isFinite(angle) || typeof boost !== 'boolean') return;
    p.target = angle;
    p.boosting = boost && p.length > MIN_LENGTH;
  }

  respawn(id: string) {
    const p = this.players.get(id);
    if (p && !p.alive) Object.assign(p, this.spawn(), { cooldown: 0 });
  }

  private feed(player: Player, points: number) {
    player.score += points;
    player.length = Math.min(MAX_LENGTH, player.length + 2 * points);
  }

  private attractDrops(players: Player[]) {
    this.drops = this.drops.filter(drop => {
      if (--drop.remaining <= 0) return false;
      let target: Player | undefined;
      let closest = MAGNET_RADIUS ** 2;
      for (const p of players) {
        if (!p.alive) continue;
        const head = p.body[0];
        const distance = delta(head.x - drop.x) ** 2 + delta(head.y - drop.y) ** 2;
        if (distance < closest) {
          target = p;
          closest = distance;
        }
      }
      if (!target) return true;
      if (closest <= (RADIUS + 8) ** 2) {
        this.feed(target, DROP_VALUE);
        return false;
      }
      // Pull faster than a boosted head, taking the short path across seams.
      const fraction = 20 / Math.sqrt(closest);
      const head = target.body[0];
      drop.x = wrap(drop.x + delta(head.x - drop.x) * fraction);
      drop.y = wrap(drop.y + delta(head.y - drop.y) * fraction);
      return true;
    });
  }

  tick() {
    for (const p of this.players.values()) {
      if (p.bot && !p.alive && --p.cooldown <= 0) this.respawn(p.id);
    }
    const live = [...this.players.values()].filter(p => p.alive);
    for (const p of live) if (p.bot) this.steerBot(p, live);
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
      p.alive = !live.some(other =>
        other !== p && other.body.some(part => near(head, part, RADIUS * 2)));
    }
    for (const p of live) {
      if (!p.alive) continue;
      this.food = this.food.filter(f => {
        if (!near(f, p.body[0], RADIUS + 6)) return true;
        this.feed(p, 1);
        return false;
      });
    }
    this.attractDrops(live);
    for (const p of live) {
      if (p.alive) continue;
      if (p.bot) p.cooldown = 50;
      // Spread rewards from head to tail, including both ends on long trails.
      const count = Math.ceil(p.body.length / 4);
      for (let i = 0; i < count; i++) {
        const part = p.body[Math.round(i * (p.body.length - 1) / Math.max(1, count - 1))];
        this.drops.push({ ...part, id: ++this.nextDrop, colour: p.colour, remaining: DROP_TICKS });
      }
    }
    if (this.drops.length > MAX_DROPS) this.drops.splice(0, this.drops.length - MAX_DROPS);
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
    // Older open tabs iterate this field until they refresh.
    return { type: 'state', obstacles: [], food: this.food.map(pack),
      drops: this.drops.map(d => [d.id, Math.round(d.x), Math.round(d.y), d.colour]),
      players: [...this.players.values()].map(({ id, bot, name, colour, alive, score, angle, boosting, body }) =>
        ({ id, bot, name, colour, alive, score, angle, boosting, body: alive ? body.map(pack) : [pack(body[0])] })) };
  }
}

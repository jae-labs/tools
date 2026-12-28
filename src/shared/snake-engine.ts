import { styleId, suits } from './snake-styles.ts';
import {
  POWERS,
  radius,
  orbColour,
  type Pickup,
  type Timers,
  DROP_VALUE,
  TICK_MS,
  SIZE,
  RADIUS,
  START_LENGTH,
  MIN_LENGTH,
  MAX_BODY_LENGTH,
  delta,
  wrap,
  type GameState,
  type Point,
  type Position,
  type Snake,
} from './snake.ts';

const STEP = 8;
const FOOD_COUNT = 460;
const MAGNET_RADIUS = 88;
const MAX_DROPS = 460;
const DROP_TICKS = 30_000 / TICK_MS;
const SPATIAL_CELL = 96; // > max combined giant+giant collision diameter (38 + 38 = 76)
const GRID_DIM = SIZE / SPATIAL_CELL; // 30
export const SAFE_SPAWN_RADIUS = 380;
export const SAFE_HEAD_RADIUS = 520;
export const SPAWN_GRACE_TICKS = 60; // 3 seconds at 50ms/tick
type Drop = Point & { id: number; colour: string; remaining: number };

type Player = {
  powers: Timers; look: number; steps: number; bot: boolean; cooldown: number; id: string; name: string; colour: string; body: Point[]; score: number; alive: boolean;
  angle: number; target: number; boosting: boolean; boostTicks: number; length: number; spawning: number;
};
const near = (a: Point, b: Point, radius: number) =>
  delta(a.x - b.x) ** 2 + delta(a.y - b.y) ** 2 <= radius ** 2;
const distSq = (a: Point, b: Point) =>
  delta(a.x - b.x) ** 2 + delta(a.y - b.y) ** 2;
const pack = ({ x, y }: Point): Position => [Math.round(x), Math.round(y)];

export class SnakeGame {
  players = new Map<string, Player>();
  food: Point[] = [];
  private drops: Drop[] = [];
  private nextDrop = 0;
  private movingFood: (Omit<Drop, 'remaining'> & { from: Position })[] = [];
  pickups: Pickup[] = [];

  private replenishPowers() {
    // Limit pickups per sector so every part of the arena has a chance.
    const sector = SIZE / 6;
    const occupied = new Set(this.pickups.map(p => Math.floor(p.y / sector) * 6 + Math.floor(p.x / sector)));
    for (let i = 0; i < 36; i++) {
      if (occupied.has(i)) continue;
      const x = Math.round((i % 6 + .15 + this.random() * .7) * sector);
      const y = Math.round((Math.floor(i / 6) + .15 + this.random() * .7) * sector);
      if ([...this.players.values()].some(p => p.alive && near(p.body[0], { x, y }, 120))) continue;
      this.pickups.push({ x, y, kind: POWERS[Math.floor(this.random() * POWERS.length)] });
    }
  }
  constructor(private random: () => number = Math.random, private spawnGraceTicks = SPAWN_GRACE_TICKS) {
    this.refill();
    this.replenishPowers();
  }

  private refill() {
    // Limit attempts even when the random source repeats.
    for (let i = 0; i < FOOD_COUNT * 2 && this.food.length + this.movingFood.length < FOOD_COUNT; i++) {
      const point = { x: this.random() * SIZE, y: this.random() * SIZE };
      if (!this.food.some(f => near(f, point, 12))) this.food.push(point);
    }
  }

  private spawn() {
    const start = Math.floor(this.random() * 900);
    const live = [...this.players.values()].filter(p => p.alive);
    const minBodySq = SAFE_SPAWN_RADIUS ** 2;
    const minHeadSq = SAFE_HEAD_RADIUS ** 2;
    let best: { x: number; y: number; score: number } | undefined;
    let chosen: { x: number; y: number } | undefined;

    for (let i = 0; i < 900; i++) {
      const index = (start + i * 137) % 900;
      const x = index % 30 * 96, y = Math.floor(index / 30) * 96;
      // Clear the entire starting trail plus immediate forward travel.
      const inTightLane = (point: Point) => Math.abs(delta(point.y - y)) < 60 && Math.abs(delta(point.x - x)) < 220;
      if (live.some(p => p.body.some(inTightLane))) continue;
      if (live.length === 0) {
        chosen = { x, y };
        break;
      }

      const probes: Point[] = [{ x, y }, { x: wrap(x - 68), y }, { x: wrap(x - 136), y }];
      let minBodyDistSq = Infinity;
      let minHeadDistSq = Infinity;
      let hasWideLaneThreat = false;

      for (const p of live) {
        const hd = distSq(p.body[0], probes[0]);
        if (hd < minHeadDistSq) minHeadDistSq = hd;
        for (const part of p.body) {
          const dx = delta(part.x - x);
          const dy = delta(part.y - y);
          if (Math.abs(dy) < 110 && dx > -260 && dx < 360) hasWideLaneThreat = true;
          for (const probe of probes) {
            const d = distSq(part, probe);
            if (d < minBodyDistSq) minBodyDistSq = d;
          }
        }
      }

      if (!hasWideLaneThreat && minBodyDistSq >= minBodySq && minHeadDistSq >= minHeadSq) {
        chosen = { x, y };
        break;
      }
      if (!best || minBodyDistSq > best.score) {
        best = { x, y, score: minBodyDistSq };
      }
    }

    const spot = chosen ?? best;
    if (!spot) return;
    const { x, y } = spot;
    const body = Array.from({ length: START_LENGTH }, (_, j) => ({ x: wrap(x - STEP * j), y }));
    this.food = this.food.filter(f => !body.some(part => near(part, f, RADIUS + 5)));
    return { body, steps: 0, powers: { vision: 0, shield: 0, giant: 0, magnet: 0 }, angle: 0, target: 0, length: START_LENGTH, alive: true, score: 0, boosting: false, boostTicks: 0, spawning: this.spawnGraceTicks };
  }

  join(id: string, name: string, bot = false, appearance?: unknown): boolean {
    if (this.players.has(id)) return false;
    const spawn = this.spawn();
    if (!spawn) return false;
    const used = new Set([...this.players.values()].map(player => player.look));
    const free = suits.findIndex((_, i) => !used.has(i));
    const look = appearance === undefined ? (free < 0 ? this.players.size % suits.length : free) : styleId(appearance);
    const { colour } = suits[look];
    this.players.set(id, { look, id, name, colour, bot, cooldown: 0, ...spawn });
    return true;
  }

  continueOffline(
    id: string,
    previous: Pick<Snake, 'name' | 'look' | 'colour' | 'score' | 'length' | 'angle' | 'powers' | 'body'>,
  ): boolean {
    if (this.players.has(id)) return false;
    const look = styleId(previous.look);
    const colour = previous.colour || suits[look].colour;
    const angle = typeof previous.angle === 'number' && Number.isFinite(previous.angle) ? previous.angle : 0;
    const powers: Timers = {
      vision: Number.isFinite(previous.powers?.vision) && previous.powers.vision > 0 ? previous.powers.vision : 0,
      shield: Number.isFinite(previous.powers?.shield) && previous.powers.shield > 0 ? previous.powers.shield : 0,
      giant: Number.isFinite(previous.powers?.giant) && previous.powers.giant > 0 ? previous.powers.giant : 0,
      magnet: Number.isFinite(previous.powers?.magnet) && previous.powers.magnet > 0 ? previous.powers.magnet : 0,
    };
    const score = Number.isFinite(previous.score) && previous.score > 0 ? Math.floor(previous.score) : 0;
    const length = Number.isFinite(previous.length)
      ? Math.min(MAX_BODY_LENGTH, Math.max(START_LENGTH, Math.floor(previous.length)))
      : START_LENGTH;
    const body = previous.body.length > 0
      ? previous.body.slice(0, MAX_BODY_LENGTH).map(([x, y]) => ({ x: wrap(x), y: wrap(y) }))
      : this.spawn()?.body;
    if (!body) return false;
    this.food = this.food.filter(f => !body.some(part => near(part, f, RADIUS + 5)));
    this.players.set(id, {
      id,
      name: previous.name,
      look,
      colour,
      bot: false,
      cooldown: 0,
      body,
      steps: 0,
      powers,
      angle,
      target: angle,
      length,
      alive: true,
      score,
      boosting: false,
      boostTicks: 0,
      spawning: 0,
    });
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
      this.movingFood = [];
    }
  }

  status(capacity: number) {
    let players = 0;
    let bots = 0;
    for (const p of this.players.values()) {
      if (p.bot) bots++;
      else players++;
    }
    return { players, bots, capacity };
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

  respawn(id: string): boolean {
    const p = this.players.get(id);
    if (!p || p.alive) return false;
    const next = this.spawn();
    if (!next) return false;
    Object.assign(p, next, { cooldown: 0 });
    return true;
  }

  private feed(player: Player, points: number) {
    player.score += points;
    player.length = Math.min(MAX_BODY_LENGTH, player.length + 2 * points);
  }

  private nearest(point: Point, players: Player[], range: number) {
    let target: Player | undefined;
    let closest = Infinity;
    for (const p of players) {
      const head = p.body[0];
      const distance = delta(head.x - point.x) ** 2 + delta(head.y - point.y) ** 2;
      if (distance < closest && distance <= (p.powers.magnet ? 205 : range) ** 2) {
        target = p;
        closest = distance;
      }
    }
    return target;
  }

  private pull(orb: Point, target: Player, points: number) {
    const head = target.body[0];
    const x = delta(head.x - orb.x), y = delta(head.y - orb.y);
    const distance = Math.hypot(x, y);
    if (distance <= radius(target) + 8) {
      this.feed(target, points);
      return false;
    }
    const fraction = Math.min(1, (target.powers.magnet ? 30 : 20) / distance);
    orb.x = wrap(orb.x + x * fraction);
    orb.y = wrap(orb.y + y * fraction);
    return true;
  }

  private collect(survivors: Player[]) {
    this.pickups = this.pickups.filter(item => {
      const player = survivors.find(p => near(item, p.body[0], radius(p) + 22));
      if (!player) return true;
      player.powers[item.kind] = (item.kind === 'shield' ? 6000 : 10000) / TICK_MS;
      return false;
    });
    this.replenishPowers();
    this.drops = this.drops.filter(drop => {
      if (--drop.remaining <= 0) return false;
      const target = this.nearest(drop, survivors, MAGNET_RADIUS);
      return !target || this.pull(drop, target, DROP_VALUE);
    });
    this.movingFood = this.movingFood.filter(orb => {
      const target = this.nearest(orb, survivors, 80);
      orb.from = pack(orb);
      if (target) return this.pull(orb, target, 1);
      this.food.push({ x: orb.x, y: orb.y });
      return false;
    });
    this.food = this.food.filter(f => {
      const target = this.nearest(f, survivors, 60);
      if (!target) return true;
      const orb = { ...f, from: pack(f), colour: orbColour(f.x, f.y), id: ++this.nextDrop };
      if (this.pull(orb, target, 1)) this.movingFood.push(orb);
      return false;
    });
  }

  tick() {
    for (const p of this.players.values()) {
      if (p.bot && !p.alive && --p.cooldown <= 0) this.respawn(p.id);
    }
    const live = [...this.players.values()].filter(p => p.alive);
    for (const p of live) if (p.bot) this.steerBot(p, live);
    for (const p of live) {
      if (p.spawning > 0) p.spawning--;
      for (const kind of POWERS) if (p.powers[kind]) p.powers[kind]--;
      const diff = p.target - p.angle;
      p.angle += Math.max(-0.3, Math.min(0.3, Math.atan2(Math.sin(diff), Math.cos(diff))));
      const visibleLength = p.body.length;
      p.steps = p.boosting ? 2 : 1;
      for (let i = 0; i < p.steps; i++) {
        const head = p.body[0];
        p.body.unshift({ x: wrap(head.x + STEP * Math.cos(p.angle)), y: wrap(head.y + STEP * Math.sin(p.angle)) });
      }
      if (p.boosting && ++p.boostTicks >= 3) {
        p.boostTicks = 0;
        const cost = Math.ceil(p.length / 120);
        p.length = Math.max(MIN_LENGTH, p.length - cost);
        // Spend visible segments even when a large pickup has queued more growth.
        p.body.length = Math.min(p.body.length, Math.max(MIN_LENGTH, visibleLength - cost));
        if (p.length === MIN_LENGTH) p.boosting = false;
      }
      p.body.length = Math.min(p.body.length, p.length, MAX_BODY_LENGTH, p.boosting ? visibleLength : Infinity);
    }

    // Build toroidal spatial hash grid for fast collision checks across wrap seams.
    const grid = new Map<number, { owner: Player; point: Point; rad: number }[]>();
    for (const p of live) {
      if (p.spawning > 0) continue;
      const rad = radius(p);
      for (const part of p.body) {
        const gx = Math.floor(wrap(part.x) / SPATIAL_CELL);
        const gy = Math.floor(wrap(part.y) / SPATIAL_CELL);
        const key = gy * GRID_DIM + gx;
        let bucket = grid.get(key);
        if (!bucket) {
          bucket = [];
          grid.set(key, bucket);
        }
        bucket.push({ owner: p, point: part, rad });
      }
    }

    // Resolve every impact against the same frame before scattering food.
    // Spawning snakes are intangible on both sides so neither side dies accidentally.
    for (const p of live) {
      if (p.spawning > 0) { p.alive = true; continue; }
      if (p.powers.shield > 0) { p.alive = true; continue; }
      const head = p.body[0];
      const selfRad = radius(p);
      const gx = Math.floor(wrap(head.x) / SPATIAL_CELL);
      const gy = Math.floor(wrap(head.y) / SPATIAL_CELL);
      let hit = false;
      outer: for (let dy = -1; dy <= 1; dy++) {
        const ny = (gy + dy + GRID_DIM) % GRID_DIM;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = (gx + dx + GRID_DIM) % GRID_DIM;
          const bucket = grid.get(ny * GRID_DIM + nx);
          if (!bucket) continue;
          for (const entry of bucket) {
            if (entry.owner === p) continue;
            if (near(head, entry.point, selfRad + entry.rad)) {
              hit = true;
              break outer;
            }
          }
        }
      }
      p.alive = !hit;
    }

    this.collect(live.filter(p => p.alive));
    for (const p of live) {
      if (p.alive) continue;
      if (p.bot) p.cooldown = 50;
      // Cap death drops by earned score so suicide-feeding can never multiply points.
      const earnedDrops = Math.max(1, Math.floor(p.score / DROP_VALUE));
      const count = p.score === 0 ? 1 : Math.min(MAX_DROPS, Math.ceil(p.body.length / 4), earnedDrops);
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
    const { food, ...moving } = this.snapshot(this.frames < 39);
    const packed = JSON.stringify(food);
    if (++this.frames < 40 && packed === this.lastFood) return moving;
    this.lastFood = packed;
    this.frames = 0;
    return { ...moving, food };
  }

  snapshot(incremental = false): GameState {
    // Older open tabs iterate this field until they refresh.
    return { type: 'state', obstacles: [], food: this.food.map(pack),
      pickups: this.pickups,
      movingFood: this.movingFood.map(d => [d.id, Math.round(d.x), Math.round(d.y), d.colour, ...d.from]),
      drops: this.drops.map(d => [d.id, Math.round(d.x), Math.round(d.y), d.colour]),
      players: [...this.players.values()].map(({ id, bot, name, colour, powers, alive, score, angle, boosting, body, steps, look, length, spawning }) => {
        const partial = incremental && alive && steps > 0 && body.length > 64;
        return { id, bot, name, colour, powers, alive, score, angle, boosting, look, length,
          spawning: spawning > 0 ? spawning : undefined,
          trailLength: partial ? body.length : undefined,
          body: (alive ? partial ? body.slice(0, steps) : body : [body[0]]).map(pack) };
      }) };
  }
}

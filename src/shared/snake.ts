export const SIZE = 2880;
export const TICK_MS = 50;
export const RADIUS = 13;
export const START_LENGTH = 18;
export const MIN_LENGTH = 10;
export const MAX_BODY_LENGTH = 500;
export const wrap = (v: number) => (v % SIZE + SIZE) % SIZE;
export const delta = (v: number) => v - SIZE * Math.round(v / SIZE);
export type Point = { x: number; y: number };
export type Position = [number, number];
export const DROP_VALUE = 5;
export type Drop = [id: number, x: number, y: number, colour: string];
export const POWERS = ['vision', 'shield', 'giant', 'magnet'] as const;
export type Power = typeof POWERS[number];
export type Timers = Record<Power, number>;
export type Pickup = Point & { kind: Power };
export function radius(p: { powers?: Timers; length?: number; boosting?: boolean }) {
  const length = p.length ?? START_LENGTH;
  const extra = length >= 360 ? 13
    : length >= 220 ? 10
    : length >= 130 ? 7
    : length >= 75 ? 4
    : length >= 36 ? 2
    : 0;
  const base = RADIUS + extra;
  const giant = p.powers?.giant ? Math.min(base * (21 / RADIUS), base + 12) : base;
  return giant * (p.boosting ? .88 : 1);
}
export const orbColours = ['#ffed37', '#00f6ff', '#ff249c', '#47ffbc', '#b469ff', '#ff784c'];
export const orbColour = (x: number, y: number) => orbColours[(Math.round(x) + Math.round(y)) % orbColours.length];
export type Snake = {
  id: string; bot: boolean; name: string; colour: string; score: number; alive: boolean;
  look: number; length: number; trailLength?: number; spawning?: number; powers: Timers; angle: number; boosting: boolean; body: Position[];
};
export type GameState = { type: 'state'; obstacles: []; players: Snake[]; food: Position[]; drops: Drop[]; movingFood: [...Drop, fromX: number, fromY: number][]; pickups: Pickup[] };

// Long trails transmit only new points between full snapshots.
export function restoreTrail(next: Snake, previous?: Snake): Snake {
  if (!next.trailLength || !previous?.alive) return next;
  return { ...next, body: next.body.concat(previous.body.slice(0, next.trailLength - next.body.length)) };
}

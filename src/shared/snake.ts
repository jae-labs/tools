export const SIZE = 2880;
export const TICK_MS = 50;
export const RADIUS = 13;
export const START_LENGTH = 18;
export const MIN_LENGTH = 10;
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
export type Look = {
  shape: 'snake' | 'worm';
  build: 'slim' | 'regular' | 'fat';
  gear: 'helmet' | 'hat' | 'none';
};
export function parseLook(value: unknown): Look {
  const v = (value && typeof value === 'object' ? value : {}) as Partial<Look>;
  return {
    shape: v.shape === 'worm' ? 'worm' : 'snake',
    build: v.build === 'slim' || v.build === 'fat' ? v.build : 'regular',
    gear: v.gear === 'hat' || v.gear === 'none' ? v.gear : 'helmet',
  };
}
export function radius(p: { powers?: Timers; look?: Look; length?: number; boosting?: boolean }) {
  const width = p.look?.build === 'slim' ? .82 : p.look?.build === 'fat' ? 1.22 : 1;
  const growth = Math.max(0, (p.length ?? START_LENGTH) - START_LENGTH);
  return (RADIUS + 12 * growth / (growth + 135)) * width *
    (p.powers?.giant ? 21 / RADIUS : 1) * (p.boosting ? .88 : 1);
}
export const orbColours = ['#ffed37', '#00f6ff', '#ff249c', '#47ffbc', '#b469ff', '#ff784c'];
export const orbColour = (x: number, y: number) => orbColours[(Math.round(x) + Math.round(y)) % orbColours.length];
export type Snake = {
  id: string; bot: boolean; name: string; colour: string; score: number; alive: boolean;
  look: Look; length: number; trailLength?: number; powers: Timers; angle: number; boosting: boolean; body: Position[];
};
export type GameState = { type: 'state'; obstacles: []; players: Snake[]; food: Position[]; drops: Drop[]; movingFood: [...Drop, fromX: number, fromY: number][]; pickups: Pickup[] };

// Long trails transmit only new points between full snapshots.
export function restoreTrail(next: Snake, previous?: Snake): Snake {
  if (!next.trailLength || !previous?.alive) return next;
  return { ...next, body: next.body.concat(previous.body.slice(0, next.trailLength - next.body.length)) };
}

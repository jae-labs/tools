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
export type Snake = {
  id: string; bot: boolean; name: string; colour: string; score: number; alive: boolean;
  angle: number; boosting: boolean; body: Position[];
};
export type GameState = { type: 'state'; obstacles: []; players: Snake[]; food: Position[]; drops: Drop[] };

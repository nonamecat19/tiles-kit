export type SwipeSide = 'start' | 'end' | 'bottom';

export const START = 8;
const PART = 0.3;
const FAST = 0.5;

export const wayOf = (side: SwipeSide, rtl: boolean): 1 | -1 =>
  side === 'bottom' ? 1 : (side === 'end') !== rtl ? 1 : -1;

export function leaves(distance: number, speed: number, length: number): boolean {
  if (distance <= 0 || speed < -FAST / 2) return false;
  return distance > length * PART || (speed > FAST && distance > START);
}

import { useInsertionEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

export { isRtl } from '../web';

export function useLatest<T>(value: T): RefObject<T> {
  const latest = useRef(value);
  useInsertionEffect(() => {
    latest.current = value;
  });
  return latest;
}

export function useValue<T>(
  value: T | undefined,
  first: T,
  tell: ((next: T) => void) | undefined,
): [now: T, change: (next: T) => void] {
  const [own, setOwn] = useState(first);
  return [
    value === undefined ? own : value,
    (next) => {
      if (value === undefined) setOwn(next);
      tell?.(next);
    },
  ];
}

export interface Limits {
  min: number;
  max: number;
  step: number | 'any';
}

const tidy = (value: number) => Number(value.toFixed(10));
const SLACK = 1e-7;
const ROUNDS = {
  near: Math.round,
  down: (steps: number) => Math.floor(steps + SLACK),
  up: (steps: number) => Math.ceil(steps - SLACK),
};

export function snap(value: number, { min, max, step }: Limits, way: keyof typeof ROUNDS = 'near'): number {
  if (step === 'any' || step <= 0) return tidy(Math.min(max, Math.max(min, value)));
  const base = Number.isFinite(min) ? min : 0;
  const most = Number.isFinite(max) ? ROUNDS.down((max - base) / step) : Infinity;
  const steps = Math.min(most, ROUNDS[way]((value - base) / step));
  return tidy(Math.max(min, base + steps * step));
}

export function stepBy(value: number, by: 1 | -1, limits: Limits): number {
  const { min, step } = limits;
  if (step === 'any' || step <= 0) return snap(value + by, limits);
  const base = Number.isFinite(min) ? min : 0;
  const steps = (value - base) / step;
  return snap(base + (by > 0 ? Math.floor(steps + SLACK) + 1 : Math.ceil(steps - SLACK) - 1) * step, limits);
}

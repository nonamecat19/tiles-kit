import { describe, expect, test } from 'vitest';
import {
  createModel,
  createMotion,
  dragTo,
  drop,
  frames,
  hitTile,
  mark,
  pickUp,
  reorder,
  resolveSettings,
  retarget,
  step,
  tiltTo,
} from '../src/index';
import type { FrameSet, MotionState, Settings } from '../src/index';
import { DEMO, planOf } from './engine.helpers';

const IDS = DEMO.map((spec) => spec.id);
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function freeze<T>(value: T): T {
  if (value && typeof value === 'object') Object.values(value).forEach(freeze);
  return Object.freeze(value);
}

function findNotPlain(value: unknown, path = 'state', above: unknown[] = []): string | null {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? null : `${path} is ${value}`;
  if (typeof value !== 'object') return `${path} is a ${typeof value}`;
  if (above.includes(value)) return `${path} is a cycle`;
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype)
    return `${path} is not a plain object`;
  for (const [key, inner] of Object.entries(value)) {
    const found = findNotPlain(inner, `${path}.${key}`, [...above, value]);
    if (found) return found;
  }
  return null;
}

type Scene = [act: (state: MotionState, settings: Settings) => void, steps: number];

const sceneFor = (settings: Settings): Scene[] => {
  const wide = freeze(planOf(1152, settings));
  const narrow = freeze(planOf(600, settings));
  const moved = freeze(planOf(600, settings, reorder(createModel(), IDS, 'edit', 'clock')));
  return [
    [(state, s) => retarget(state, wide, s, { jump: true }), 1],
    [(state, s) => retarget(state, narrow, s), 25],
    [(state, s) => retarget(state, planOf(590, s), s, { ride: true }), 10],
    [(state) => void pickUp(state, hitTile(state, 30, 30) ?? 'sky', 30, 30), 1],
    [(state) => void dragTo(state, 200, 260, 0), 8],
    [(state, s) => retarget(state, moved, s), 5],
    [(state, s) => void drop(state, s), 12],
    [(state) => mark(state, 'cpu'), 2],
    [(state) => tiltTo(state, 'sky', 100, 100, 3), 400],
  ];
};

function play(settings: Settings, keep: (state: MotionState) => MotionState): string[] {
  let state = keep(createMotion());
  const out: string[] = [];
  for (const [act, steps] of sceneFor(settings)) {
    act(state, settings);
    state = keep(state);
    for (let i = 0; i < steps; i++) {
      const on = step(state, 1 / 60, settings);
      out.push(JSON.stringify([on, frames(state, settings)] satisfies [boolean, FrameSet]));
      state = keep(state);
    }
  }
  expect(state.moving).toBe(false);
  return out;
}

describe('motion state', () => {
  const cases: [string, Partial<Settings>][] = [
    ['cut', { stagger: 14 }],
    ['inset', { nest: 'inset', stagger: 14 }],
    ['fold', { travel: 'fold', corner: 'squircle' }],
    ['quant', { nest: 'plain', quant: 12, corner: 'bevel' }],
  ];

  test.each(cases)('is plain data at every frame: %s', (_, own) => {
    play(freeze(resolveSettings(own)), (state) => {
      expect(findNotPlain(state)).toBeNull();
      return state;
    });
  });

  test.each(cases)('survives a copy between any two frames: %s', (_, own) => {
    const settings = freeze(resolveSettings(own));
    const whole = play(settings, (state) => state);
    expect(play(settings, copy)).toEqual(whole);
    expect(play(settings, structuredClone)).toEqual(whole);
  });

  test('two walls stepped in turn do not affect each other', () => {
    const settings = resolveSettings({ stagger: 14 });
    const start = (width: number) => {
      const state = createMotion();
      retarget(state, planOf(1152, settings), settings, { jump: true });
      retarget(state, planOf(width, settings), settings);
      return state;
    };
    const draw = (state: MotionState) => {
      step(state, 1 / 60, settings);
      return JSON.stringify(frames(state, settings));
    };
    const alone = [600, 800].map((width) => {
      const state = start(width);
      return Array.from({ length: 60 }, () => draw(state));
    });
    const [a, b] = [start(600), start(800)];
    for (let i = 0; i < 60; i++) expect([draw(a!), draw(b!)]).toEqual([alone[0]![i], alone[1]![i]]);
  });

  test('a frame handed out never changes, and a tile that only slides keeps its path', () => {
    const settings = resolveSettings();
    const state = createMotion();
    retarget(state, planOf(1152, settings), settings, { jump: true });
    const rest = frames(state, settings);
    const saved = copy(rest);
    pickUp(state, 'sky', 700, 20);
    for (let i = 1; i < 20; i++) {
      dragTo(state, 700 - i * 13, 20 + i * 7, i * 16);
      step(state, 1 / 60, settings);
      const now = frames(state, settings);
      const at = now.frames.findIndex((frame) => frame.id === 'sky');
      expect(now.frames[at]!.path).toBe(rest.frames[at]!.path);
      expect(now.frames[at]!.x).not.toBe(rest.frames[at]!.x);
    }
    expect(rest).toEqual(saved);
  });
});

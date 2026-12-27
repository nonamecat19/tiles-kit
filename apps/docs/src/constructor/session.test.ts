import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { ThemePlace } from '@tiles-kit/themes';
import { createSession } from './session.ts';
import { change, design, encode } from './state.ts';

const ROOT: ThemePlace = { kind: 'root', mode: 'light' };
const gap = (value: string) => encode(change(design('noon'), ROOT, '--tk-gap', value));
const start = encode(design('noon'));

const open = () => {
  const told: string[] = [];
  const session = createSession({ state: start, onState: (state) => void told.push(state) });
  const read = () => session.now.light.vars?.['--tk-gap'];
  return { session, told, read };
};

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test('one drag is one step, and the next drag is another', () => {
  const { session, read } = open();
  session.set(ROOT, '--tk-gap', '1px', 'gap');
  session.set(ROOT, '--tk-gap', '2px', 'gap');
  session.closeGroup();
  session.set(ROOT, '--tk-gap', '3px', 'gap');
  session.undo();
  expect(read()).toBe('2px');
  session.undo();
  expect(read()).toBeUndefined();
  expect(session.canUndo).toBe(false);
  session.redo();
  expect(read()).toBe('2px');
  expect(session.canRedo).toBe(true);
});

test('an equal design is no step', () => {
  const { session } = open();
  const run = vi.fn();
  session.onChange(run);
  session.set(ROOT, '--tk-gap', session.original(ROOT, '--tk-gap'));
  expect(session.canUndo).toBe(false);
  expect(run).not.toHaveBeenCalled();
});

test('the state is told once, 300 ms after the last change', () => {
  const { session, told } = open();
  session.set(ROOT, '--tk-gap', '1px', 'gap');
  vi.advanceTimersByTime(299);
  session.set(ROOT, '--tk-gap', '2px', 'gap');
  vi.advanceTimersByTime(299);
  expect(told).toEqual([]);
  vi.advanceTimersByTime(1);
  expect(told).toEqual([gap('2px')]);
  session.set(ROOT, '--tk-gap', '3px');
  session.undo();
  vi.advanceTimersByTime(300);
  expect(told).toHaveLength(1);
});

test('its own echo is ignored, also when a newer state was told', () => {
  const { session, told, read } = open();
  session.set(ROOT, '--tk-gap', '1px');
  vi.advanceTimersByTime(300);
  session.set(ROOT, '--tk-gap', '2px');
  vi.advanceTimersByTime(300);
  expect(told).toEqual([gap('1px'), gap('2px')]);
  session.load(gap('1px'));
  session.load(gap('2px'));
  session.load(gap('2px'));
  expect(read()).toBe('2px');
});

test('a foreign state is loaded as a step and not told back', () => {
  const { session, told, read } = open();
  const run = vi.fn();
  const off = session.onChange(run);
  session.load(gap('7px'));
  vi.advanceTimersByTime(300);
  expect(read()).toBe('7px');
  expect(run).toHaveBeenCalledTimes(1);
  expect(told).toEqual([]);
  session.undo();
  expect(read()).toBeUndefined();
  off();
  session.redo();
  expect(run).toHaveBeenCalledTimes(2);
});

test('destroy cancels the waiting state and the listeners', () => {
  const { session, told } = open();
  const run = vi.fn();
  session.onChange(run);
  session.set(ROOT, '--tk-gap', '1px');
  session.destroy();
  vi.advanceTimersByTime(1000);
  expect(told).toEqual([]);
  expect(run).toHaveBeenCalledTimes(1);
});

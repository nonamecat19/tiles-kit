import { flushSync } from 'svelte';
import type { WallApi, WallInfo } from '../../src/index';

interface Page {
  log?: string[];
  layouts?: number;
  info?: WallInfo;
  stage?: WallApi | null;
  release?: () => void;
}
const page = globalThis as unknown as Page;

export const log = (text: string): void => void (page.log ??= []).push(text);

export const count = (info: WallInfo): void => {
  page.layouts = (page.layouts ?? 0) + 1;
  page.info = info;
};

export const keepStage = (read: () => WallApi | undefined): void => {
  $effect(() => {
    page.stage = read() ?? null;
    return () => {
      page.stage = null;
    };
  });
};

export const show = (names: object): void => {
  $effect(() => void Object.assign(window, names));
};

export function useScene<T extends object>(start: T): T {
  const state = $state(start);
  show({ set: (patch: Partial<T>) => flushSync(() => void Object.assign(state, patch)) });
  return state;
}

export const gate: Promise<void> =
  typeof window === 'undefined'
    ? new Promise(() => {})
    : new Promise((done) => {
        page.release = done;
      });

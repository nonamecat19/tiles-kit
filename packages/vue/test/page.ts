import { shallowRef } from 'vue';
import type { ShallowRef } from 'vue';
import type { WallApi, WallInfo } from '../src/index';

interface Page {
  log?: string[];
  layouts?: number;
  info?: WallInfo;
  stage?: WallApi | null;
  release?: () => void;
}

export const page = globalThis as unknown as Page;
export const log = (text: string): void => void (page.log ??= []).push(text);
export const give = (values: object): void => void (typeof window === 'undefined' || Object.assign(window, values));

export function count(info: WallInfo): void {
  page.layouts = (page.layouts ?? 0) + 1;
  page.info = info;
}

export function useScene<T extends object>(first: T): ShallowRef<T> {
  const state = shallowRef(first) as ShallowRef<T>;
  give({ set: (patch: Partial<T>) => void (state.value = { ...state.value, ...patch }) });
  return state;
}

import { wall } from '@tiles-kit/core';
import type { Wall, WallInfo, WallOptions } from '@tiles-kit/core';
import { h } from '../../../src/lab/index.ts';
import './kit.css';

export interface BoxOptions {
  html: string;
  options?: WallOptions;
  sizes?: boolean;
  start?: boolean;
  before?: (el: HTMLElement) => void;
  ready?: (api: Wall) => void;
}

export interface Box {
  element: HTMLElement;
  el: HTMLElement;
  readonly wall: Wall | null;
  set(options: WallOptions): void;
  run(action: (api: Wall) => void): void;
  create(): Wall;
  destroy(): void;
}

export function whenConnected(run: () => void): () => void {
  let live = true;
  queueMicrotask(() => live && run());
  return () => {
    live = false;
  };
}

export function showSizes(el: HTMLElement): void {
  el.addEventListener('tk-layout', (event) => {
    for (const [id, item] of Object.entries((event as CustomEvent<WallInfo>).detail.items)) {
      const inner = el.querySelector(`:scope > [data-tile="${id}"] > [data-in]`);
      if (!inner) continue;
      let note = inner.querySelector(':scope > .wb-size');
      if (!note) inner.append((note = h('small', { class: 'wb-size' })));
      const text = `${item.w}×${item.h}`;
      if (note.textContent !== text) note.textContent = text;
    }
  });
}

export function box({ html, options = {}, sizes = false, start = true, before, ready }: BoxOptions): Box {
  const element = h('div', { class: 'wb' });
  element.innerHTML = html;
  const el = element.querySelector<HTMLElement>('[data-wall]')!;
  const own: WallOptions = { ...options };
  let api: Wall | null = null;
  if (sizes) showSizes(el);
  before?.(el);
  const create = () => {
    api = wall(el, own);
    return api;
  };
  const cancel = whenConnected(() => {
    if (!start) return;
    const made = create();
    ready?.(made);
  });
  return {
    element,
    el,
    get wall() {
      return api;
    },
    set(next) {
      Object.assign(own, next);
      api?.set(next);
    },
    run(action) {
      if (api) action(api);
    },
    create,
    destroy() {
      cancel();
      api?.destroy();
      api = null;
    },
  };
}

export interface TileAttrs {
  size?: string;
  plain?: string;
  cut?: string;
  slot?: string;
  area?: string;
  tone?: 'a' | 'b' | 'c' | 'd';
  mat?: string;
  label?: string;
  content?: string;
}

const NAMES = {
  size: 'size',
  plain: 'size-plain',
  cut: 'cut',
  slot: 'slot',
  area: 'area',
  tone: 'tone',
  mat: 'mat',
  label: 'label',
} as const;

export function tile(id: string, attrs: TileAttrs = {}): string {
  const list = (Object.keys(NAMES) as (keyof typeof NAMES)[]).flatMap((key) =>
    attrs[key] ? [`data-${NAMES[key]}="${attrs[key]}"`] : [],
  );
  return `  <div ${[`data-tile="${id}"`, ...list].join(' ')}>\n    ${attrs.content ?? `<div data-in>${id.toUpperCase()}</div>`}\n  </div>`;
}

export const wallHtml = (tiles: readonly string[], attributes = ''): string =>
  `<div data-wall${attributes && ` ${attributes}`}>\n${tiles.join('\n')}\n</div>`;

export const NINE: readonly string[] = [
  tile('a', { size: '3x2 4:2x2', tone: 'a' }),
  tile('b', { size: '2x1', tone: 'b' }),
  tile('c', { size: '1x2', tone: 'c' }),
  tile('d', { size: '2x2', tone: 'd' }),
  tile('e', { size: '1x1', tone: 'b' }),
  tile('f', { size: '2x1', tone: 'c' }),
  tile('g', { size: '1x1', tone: 'a' }),
  tile('h', { size: '3x1 4:2x1', tone: 'd' }),
  tile('i', { size: '1x1', tone: 'b' }),
];

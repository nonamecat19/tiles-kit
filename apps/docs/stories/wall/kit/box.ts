import { wall } from '@tiles-kit/core';
import type { Corner, Tiles, Wall, WallOptions } from '@tiles-kit/core';
import { h } from '../../../src/ui/index.ts';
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
    for (const [id, item] of Object.entries(event.detail.items)) {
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
  w?: number;
  h?: number;
  cut?: Corner;
  cutW?: number;
  cutH?: number;
  slot?: string;
  area?: string;
  tone?: 'a' | 'b' | 'c' | 'd';
  mat?: string;
  label?: string;
  content?: string;
}

const NAMES = {
  w: 'w',
  h: 'h',
  cut: 'cut',
  cutW: 'cut-w',
  cutH: 'cut-h',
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
  tile('a', { w: 3, h: 2, tone: 'a' }),
  tile('b', { w: 2, h: 1, tone: 'b' }),
  tile('c', { w: 1, h: 2, tone: 'c' }),
  tile('d', { w: 2, h: 2, tone: 'd' }),
  tile('e', { w: 1, h: 1, tone: 'b' }),
  tile('f', { w: 2, h: 1, tone: 'c' }),
  tile('g', { w: 1, h: 1, tone: 'a' }),
  tile('h', { w: 3, h: 1, tone: 'd' }),
  tile('i', { w: 1, h: 1, tone: 'b' }),
];

export const NINE_TILES: Tiles = {
  a: { size: { w: 3, h: 2, upTo: { 4: { w: 2, h: 2 } } } },
  h: { size: { w: 3, h: 1, upTo: { 4: { w: 2, h: 1 } } } },
};

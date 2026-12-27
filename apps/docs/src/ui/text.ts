import type { Mode } from '@tiles-kit/themes';
import { h } from './dom.ts';
import type { Child } from './dom.ts';

export function rich(text: string): DocumentFragment {
  const out = document.createDocumentFragment();
  text.split('`').forEach((part, i) => {
    if (part) out.append(i % 2 ? h('code', {}, part) : part);
  });
  return out;
}

export const p = (text: string, className?: string) => h('p', { class: className }, rich(text));
export const list = (items: readonly string[], ordered = false) =>
  h(ordered ? 'ol' : 'ul', {}, ...items.map((text) => h('li', {}, rich(text))));
export const note = (...texts: string[]) => h('div', { class: 'doc-note' }, ...texts.map((text) => p(text)));

export function doc(mode: Mode, ...children: Child[]): HTMLElement {
  return h('div', { class: 'doc', 'data-look': mode }, h('main', { class: 'doc-page' }, ...children));
}

export function table(head: readonly string[], rows: readonly (readonly Child[])[], label: string): HTMLElement {
  return h(
    'div',
    { class: 'doc-scroll', tabindex: 0, role: 'region', 'aria-label': label },
    h(
      'table',
      { class: 'doc-table' },
      h('thead', {}, h('tr', {}, ...head.map((text) => h('th', { scope: 'col' }, text)))),
      h(
        'tbody',
        {},
        ...rows.map((cells) =>
          h('tr', {}, ...cells.map((cell, i) => (i ? h('td', {}, cell) : h('th', { scope: 'row' }, cell)))),
        ),
      ),
    ),
  );
}

export const MODES: readonly (readonly [Mode, string])[] = [
  ['light', 'Light'],
  ['dark', 'Dark'],
];

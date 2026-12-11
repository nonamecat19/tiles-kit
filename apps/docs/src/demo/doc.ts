import type { Mode } from '@tiles-kit/themes';
import './doc.css';

type Child = Node | string | number | null | undefined | false;
type Props = Record<string, string | number | boolean | EventListener | undefined>;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (typeof value === 'function') el.addEventListener(name.slice(2).toLowerCase(), value);
    else el.setAttribute(name, value === true ? '' : String(value));
  }
  for (const child of children)
    if (child !== null && child !== undefined && child !== false)
      el.append(child instanceof Node ? child : String(child));
  return el;
}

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

export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = h('textarea', { class: 'doc-hidden' });
    area.value = text;
    document.body.append(area);
    const active = document.activeElement;
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    if (active instanceof HTMLElement) active.focus();
    return done;
  }
}

export function copyButton(read: () => string, label = 'Copy'): HTMLButtonElement {
  const button = h('button', { type: 'button', class: 'doc-btn', 'aria-live': 'polite' }, label);
  button.addEventListener('click', async () => {
    button.textContent = (await copy(read())) ? 'Copied' : 'Failed';
    setTimeout(() => (button.textContent = label), 1500);
  });
  return button;
}

export interface CodeBlock {
  element: HTMLElement;
  set(text: string): void;
}

export function codeBlock(text: string, label = 'Code'): CodeBlock {
  const code = h('code', {}, text);
  return {
    element: h(
      'div',
      { class: 'doc-code' },
      h('pre', { tabindex: 0, role: 'region', 'aria-label': label }, code),
      copyButton(() => code.textContent ?? ''),
    ),
    set(next) {
      code.textContent = next;
    },
  };
}

export const code = (text: string, label?: string) => codeBlock(text, label).element;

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

let groups = 0;

export interface Choice<T extends string> {
  element: HTMLFieldSetElement;
  set(value: T): void;
}

export function choice<T extends string>(
  legend: string,
  options: readonly (readonly [T, string])[],
  value: T,
  onPick: (value: T) => void,
): Choice<T> {
  const name = `doc-choice-${++groups}`;
  const inputs = options.map(([id]) => h('input', { type: 'radio', name, value: id, checked: id === value }));
  const element = h(
    'fieldset',
    { class: 'doc-choice' },
    h('legend', {}, legend),
    ...options.map(([, text], i) => h('label', {}, inputs[i], h('span', {}, text))),
  );
  element.addEventListener('change', (event) => onPick((event.target as HTMLInputElement).value as T));
  return {
    element,
    set(next) {
      for (const input of inputs) input.checked = input.value === next;
    },
  };
}

export const MODES: readonly (readonly [Mode, string])[] = [
  ['light', 'Light'],
  ['dark', 'Dark'],
];

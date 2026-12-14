import { h } from '../ui/index.ts';

export interface Facts {
  element: HTMLElement;
  set(values: Record<string, string | number>): void;
  get(name: string): string;
}

export function facts(values: Record<string, string | number> = {}): Facts {
  const element = h('dl', { class: 'lab-facts' });
  const cells = new Map<string, HTMLElement>();
  const set: Facts['set'] = (next) => {
    for (const [name, value] of Object.entries(next)) {
      let cell = cells.get(name);
      if (!cell) {
        cell = h('dd');
        cells.set(name, cell);
        element.append(h('div', {}, h('dt', {}, name), cell));
      }
      if (cell.textContent !== String(value)) cell.textContent = String(value);
    }
  };
  set(values);
  return { element, set, get: (name) => cells.get(name)?.textContent ?? '' };
}

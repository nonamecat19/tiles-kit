import type { WallInfo } from '@tiles-kit/core';
import { button, h } from '../../../src/lab/index.ts';

export const EVENTS = ['tk-layout', 'tk-break', 'tk-rest', 'tk-order', 'tk-error'] as const;
export type EventName = (typeof EVENTS)[number];

const KEEP = 60;

function summary(name: string, detail: unknown): string {
  if (name === 'tk-layout') {
    const info = detail as WallInfo;
    return `cols ${info.cols}, rows ${info.rows}, ${Math.round(info.width)}×${Math.round(info.height)} px`;
  }
  if (name === 'tk-error') return (detail as { error: Error }).error.message;
  return JSON.stringify(detail);
}

export interface EventLog {
  element: HTMLElement;
  watch(el: HTMLElement): void;
}

export function eventLog(names: readonly EventName[] = EVENTS): EventLog {
  const list = h('ol', { class: 'wk-log', tabindex: 0, 'aria-label': 'Event log' });
  const empty = h('p', { class: 'lab-note' }, 'No events yet.');
  const start = performance.now();
  const clear = () => {
    list.replaceChildren();
    empty.hidden = false;
  };
  return {
    element: h(
      'div',
      { class: 'lab-code' },
      h('div', { class: 'lab-code-head' }, h('span', {}, 'Events, newest first'), button('Clear', clear, true)),
      empty,
      list,
    ),
    watch(el) {
      for (const name of names) {
        el.addEventListener(name, (event) => {
          if (name === 'tk-error') event.preventDefault();
          empty.hidden = true;
          const time = ((performance.now() - start) / 1000).toFixed(2);
          list.prepend(
            h(
              'li',
              { 'data-event': name },
              h('time', {}, `${time} s`),
              h('b', {}, name),
              h('span', {}, summary(name, (event as CustomEvent).detail)),
            ),
          );
          while (list.children.length > KEEP) list.lastElementChild!.remove();
        });
      }
    },
  };
}

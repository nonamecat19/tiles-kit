import type { WallEvents } from '@tiles-kit/core';
import { button, h } from '../../../src/ui/index.ts';

export type EventName = keyof WallEvents;
export const EVENTS: readonly EventName[] = [
  'tk-layout',
  'tk-break',
  'tk-open',
  'tk-order',
  'tk-save',
  'tk-rest',
  'tk-error',
];

const KEEP = 60;

function summary({ detail }: WallEvents[EventName]): string {
  if (detail && 'cell' in detail)
    return `cols ${detail.cols}, rows ${detail.rows}, ${Math.round(detail.width)}×${Math.round(detail.height)} px`;
  if (detail && 'error' in detail) return `${detail.error.code}: ${detail.error.message}`;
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
              h('span', {}, summary(event)),
            ),
          );
          while (list.children.length > KEEP) list.lastElementChild!.remove();
        });
      }
    },
  };
}

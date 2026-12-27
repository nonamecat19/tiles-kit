import { mount, notifications } from '@tiles-kit/components';
import { CHARTS } from './cards.ts';

export function attach(element: HTMLElement): { destroy(): void } {
  const off = new AbortController();
  for (const one of element.querySelectorAll<HTMLInputElement>('[data-mixed]')) one.indeterminate = true;
  const stack = notifications({ root: element });
  const widgets = mount(element, {
    slider: (el) => (el.dataset['percent'] === undefined ? {} : { format: (value) => `${value} %` }),
    progress: { waiting: 'Waiting' },
    bars: (el) => CHARTS[el.dataset['chart'] ?? ''] ?? {},
  });
  element.addEventListener(
    'click',
    (event) => {
      const target = (event.target as Element).closest<HTMLElement>('button');
      if (!target) return;
      if (target.dataset['toggle'] !== undefined)
        target.setAttribute('aria-pressed', String(target.getAttribute('aria-pressed') !== 'true'));
      if (target.dataset['show'] !== undefined)
        stack.show({
          title: 'Tile removed',
          text: 'The others closed the gap.',
          kind: 'info',
          actions: target.dataset['show'] ? [{ text: 'Undo' }] : undefined,
        });
      if (target.matches('[data-part="row"]'))
        for (const one of target.closest('ul')!.querySelectorAll('button'))
          one.toggleAttribute('aria-current', one === target);
      const current = target.closest('ul')?.querySelector('button[aria-current]');
      current?.setAttribute('aria-current', 'true');
    },
    { signal: off.signal },
  );
  return {
    destroy() {
      off.abort();
      widgets.destroy();
      stack.destroy();
    },
  };
}

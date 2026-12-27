import type { Tone } from '@tiles-kit/themes';
import { attach } from './attach.ts';
import { cards, shortCards } from './cards.ts';

export type Place = 'page' | Tone;

export interface Sheet {
  readonly element: HTMLElement;
  look(theme: string, mode: string, place?: Place): void;
  destroy(): void;
}

export function sheet(
  theme: string,
  mode: string,
  options: { short?: boolean; place?: Place; heading?: 'h2' | 'h3' } = {},
): Sheet {
  const heading = options.heading ?? 'h2';
  const element = document.createElement('div');
  element.className = 'show-sheet';
  element.innerHTML = (options.short ? shortCards() : cards())
    .map(
      ({ title, wide, html }) =>
        `<section class="show-card" aria-label="${title}"${wide ? ' data-wide' : ''}><${heading}>${title}</${heading}><div class="show-body" data-tk>${html}</div></section>`,
    )
    .join('');
  const look: Sheet['look'] = (name, version, place = (element.dataset['place'] as Place | undefined) ?? 'c') => {
    element.dataset['theme'] = name;
    element.dataset['mode'] = version;
    element.dataset['place'] = place;
    for (const one of element.querySelectorAll<HTMLElement>('.show-body')) {
      if (place === 'page') delete one.dataset['tone'];
      else one.dataset['tone'] = place;
    }
  };
  look(theme, mode, options.place ?? 'c');

  let attached: { destroy(): void } | undefined;
  const frame = requestAnimationFrame(() => {
    if (!element.isConnected) return;
    attached = attach(element);
    element.dataset['live'] = '';
  });
  return {
    element,
    look,
    destroy() {
      cancelAnimationFrame(frame);
      attached?.destroy();
    },
  };
}

import type { Life } from '../shared/widget';

export function nameByTitle<O>(life: Life<HTMLElement, O>): void {
  const { el } = life;
  if (el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby')) return;
  const title = el.querySelector<HTMLElement>('[data-part="title"],h1,h2,h3');
  if (!title) return;
  if (!title.id) life.attr(title, 'id', life.id);
  life.attr(el, 'aria-labelledby', title.id);
}

import type { Wall, WallInfo } from '@tiles-kit/core';
import { h } from '../../../src/lab/index.ts';

export function shuffle(api: Wall): void {
  const saved = api.save();
  const order = [...saved.order];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  api.load({ ...saved, order });
}

export function turn(api: Wall, by = 3): void {
  const saved = api.save();
  api.load({ ...saved, order: [...saved.order.slice(by), ...saved.order.slice(0, by)] });
}

export const factsOf = (info: WallInfo): Record<string, string | number> => ({
  cols: info.cols,
  rows: info.rows,
  'cell × cellHeight': `${info.cell.toFixed(1)} × ${info.cellHeight.toFixed(1)}`,
  'width × height': `${info.width.toFixed(0)} × ${info.height.toFixed(0)}`,
  gap: info.gap,
  r: Number(info.r.toFixed(1)),
  joint: Number(info.joint.toFixed(1)),
  concave: Number(info.concave.toFixed(1)),
  order: info.order.join(', '),
  missing: info.missing.join(', ') || 'none',
});

export function resizable(
  child: HTMLElement,
  { start = 100, min = 240 }: { start?: number; min?: number } = {},
): HTMLElement {
  let percent = start;
  const grip = h('div', {
    class: 'wk-handle',
    role: 'slider',
    tabindex: 0,
    'aria-label': 'Container width',
    'aria-orientation': 'horizontal',
    'aria-valuemin': min,
    'aria-valuenow': min,
  });
  const frame = h('div', { class: 'wk-resize' }, child, grip);
  const paint = () => {
    frame.style.width = `max(min(${min}px, 100%), ${percent}%)`;
    const now = Math.round(frame.getBoundingClientRect().width);
    grip.setAttribute('aria-valuenow', String(now));
    grip.setAttribute('aria-valuemax', String(Math.round(frame.parentElement?.getBoundingClientRect().width ?? now)));
    grip.setAttribute('aria-valuetext', `${now} px`);
  };
  const move = (width: number) => {
    const full = frame.parentElement!.getBoundingClientRect().width || 1;
    percent = (Math.min(full, Math.max(min, width)) / full) * 100;
    paint();
  };
  grip.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    grip.focus();
    grip.setPointerCapture(event.pointerId);
  });
  grip.addEventListener('pointermove', (event) => {
    if (grip.hasPointerCapture(event.pointerId)) move(event.clientX - frame.getBoundingClientRect().left);
  });
  grip.addEventListener('keydown', (event) => {
    const by = event.key === 'ArrowLeft' ? -20 : event.key === 'ArrowRight' ? 20 : 0;
    if (!by) return;
    event.preventDefault();
    move(frame.getBoundingClientRect().width + by);
  });
  queueMicrotask(paint);
  return frame;
}

export function announcements(frame: HTMLElement): { element: HTMLElement; stop(): void } {
  const text = h('p', { class: 'wk-said' }, '—');
  const observer = new MutationObserver(() => {
    const said = frame.querySelector('[aria-live]')?.textContent;
    if (said) text.textContent = said;
  });
  observer.observe(frame, { childList: true, characterData: true, subtree: true });
  return {
    element: h(
      'div',
      { class: 'lab-code' },
      h('div', { class: 'lab-code-head' }, h('span', {}, 'Text the wall passes to a screen reader')),
      text,
    ),
    stop: () => observer.disconnect(),
  };
}

export function followStage(node: HTMLElement, tell: (theme: string, mode: 'light' | 'dark') => void): () => void {
  let observer: MutationObserver | undefined;
  let live = true;
  queueMicrotask(() => {
    const stage = node.closest<HTMLElement>('.tk-story');
    if (!stage || !live) return;
    const run = () => tell(stage.dataset['theme'] ?? 'masonry', stage.dataset['mode'] === 'dark' ? 'dark' : 'light');
    observer = new MutationObserver(run);
    observer.observe(stage, { attributes: true, attributeFilter: ['data-theme', 'data-mode'] });
    run();
  });
  return () => {
    live = false;
    observer?.disconnect();
  };
}

export const figure = (caption: string, child: HTMLElement): HTMLElement => {
  const text = h('figcaption');
  caption.split('`').forEach((part, i) => part && text.append(i % 2 ? h('code', {}, part) : part));
  return h('figure', {}, text, child);
};

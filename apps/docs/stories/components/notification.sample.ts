import { notifications } from '@tiles-kit/components';

export const DONE =
  '<svg data-part="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18"></path><path d="M8 12.500l2.800 2.800L16 9.500"></path></svg>';
export const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>';

export const sample = (): string => `<div style="display:grid;gap:14px;justify-items:start;max-width:360px">
  <div data-tk="notification" data-tone="a" data-kind="done" style="width:100%">
    ${DONE}
    <div data-part="content"><p data-part="title"><span data-part="word">Done: </span>Wall saved</p><p data-part="text">All tiles are in place.</p></div>
  </div>
  <button type="button" data-tk="button" data-look="line" data-show>Remove a tile</button>
</div>`;

export const start = (root: HTMLElement): (() => void) => {
  const off = new AbortController();
  const stack = notifications({ root });
  root
    .querySelector('[data-show]')
    ?.addEventListener(
      'click',
      () => stack.show({ title: 'Tile removed', text: 'The others closed the gap.', actions: [{ text: 'Undo' }] }),
      { signal: off.signal },
    );
  return () => {
    off.abort();
    stack.destroy();
  };
};

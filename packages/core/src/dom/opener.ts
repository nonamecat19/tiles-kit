import type { Ledger } from './ledger';

export interface Opener {
  enter(tile: HTMLElement): void;
  leave(): void;
}

export function createOpener(el: HTMLElement, ledger: Ledger): Opener {
  let returnTo: HTMLElement | null = null;
  return {
    enter(tile) {
      const active = el.ownerDocument.activeElement;
      if (!(active instanceof HTMLElement) || !el.contains(active) || tile.contains(active)) return;
      returnTo = active;
      if (!tile.hasAttribute('tabindex')) ledger.attr(tile, 'tabindex', '-1');
      tile.focus({ preventScroll: true });
    },
    leave() {
      returnTo?.focus({ preventScroll: true });
      returnTo = null;
    },
  };
}

import type { Ledger } from '../dom/ledger';
import { isElement } from '../dom/target';

export interface Opener {
  enter(tile: HTMLElement): void;
  leave(): void;
}

export function createOpener(el: HTMLElement, ledger: Ledger): Opener {
  let returnTo: HTMLElement | null = null;
  return {
    enter(tile) {
      const active = el.ownerDocument.activeElement;
      if (!isElement(active) || !el.contains(active) || tile.contains(active)) return;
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

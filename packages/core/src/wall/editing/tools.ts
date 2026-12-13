import { LABELS } from './labels';
import type { Labels } from './labels';
import { createLedger } from '../../dom/ledger';
import type { Ledger } from '../../dom/ledger';

const HIDDEN =
  'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';

let count = 0;

export interface EditTools {
  readonly grip: HTMLElement | null;
  show(): void;
  hide(): void;
  dress(tiles: ReadonlyMap<string, HTMLElement>, selected: string | null): void;
  forget(tile: HTMLElement): void;
  say(write: (labels: Labels) => string): void;
}

export const nameOf = (id: string, tile: HTMLElement | undefined): string =>
  tile?.dataset['label'] || tile?.getAttribute('aria-label') || id;

export function createEditTools(el: HTMLElement, base: Ledger, own: () => Partial<Labels> | undefined): EditTools {
  const uid = `tk-hint-${++count}`;
  const doc = el.ownerDocument;
  const edited = createLedger();
  let grip: HTMLElement | null = null;
  let ownGrip = false;
  let live: HTMLElement | null = null;
  let hint: HTMLElement | null = null;

  const labels = (): Labels => ({ ...LABELS, ...own() });

  const hidden = () => {
    const node = doc.createElement('div');
    node.style.cssText = HIDDEN;
    return node;
  };

  const makeGrip = () => {
    const made = doc.createElement('span');
    made.setAttribute('data-grip', '');
    made.setAttribute('aria-hidden', 'true');
    el.append(made);
    return made;
  };

  return {
    get grip() {
      return grip;
    },
    show() {
      const given = el.querySelector<HTMLElement>(':scope > [data-grip]');
      ownGrip = given === null;
      grip = given ?? makeGrip();
      live = hidden();
      live.setAttribute('aria-live', 'polite');
      hint = hidden();
      hint.id = uid;
      el.after(hint, live);
    },
    hide() {
      if (ownGrip) grip?.remove();
      else if (grip) base.restore(grip);
      live?.remove();
      hint?.remove();
      grip = live = hint = null;
      ownGrip = false;
      edited.restore();
    },
    dress(tiles, selected) {
      const text = labels();
      for (const [id, tile] of tiles) {
        edited.attr(tile, 'tabindex', '0');
        if (!tile.hasAttribute('role')) edited.attr(tile, 'role', 'group');
        edited.attr(tile, 'aria-roledescription', text.tile);
        if (!tile.hasAttribute('aria-labelledby')) edited.attr(tile, 'aria-label', nameOf(id, tile));
        edited.attr(tile, 'aria-describedby', uid);
        edited.attr(tile, 'data-sel', id === selected ? '' : null);
      }
      if (hint) hint.textContent = text.hint;
    },
    forget(tile) {
      edited.restore(tile);
    },
    say(write) {
      if (live) live.textContent = write(labels());
    },
  };
}

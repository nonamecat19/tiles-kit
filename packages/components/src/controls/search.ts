import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';
import { tell, watchValue, write } from './value';

export interface SearchOptions {
  onClear?: (() => void) | undefined;
}

export interface Search extends Widget<HTMLElement, SearchOptions> {
  readonly control: HTMLInputElement;
  clear(): void;
}

const SPEC = { name: 'search', expected: 'an HTML element', accepts: () => true };

export function search(target: HTMLElement | string, options?: SearchOptions): Search {
  return widget<HTMLElement, SearchOptions, Search>(SPEC, target, options, (life) => {
    const { el, signal, attr, on, undo } = life;
    const control = el.querySelector<HTMLInputElement>('input');
    if (!control) return life.fail('needs an <input> inside');
    const button = el.querySelector<HTMLButtonElement>('[data-part="clear"]');

    const isLocked = () => control.matches(':disabled') || control.readOnly;
    const update = () => {
      if (!signal.aborted && button) attr(button, 'hidden', control.value === '' || isLocked() ? '' : null);
    };
    const clear = () => {
      if (signal.aborted || control.value === '') return;
      write(control, '');
      tell(control, 'input', 'change');
      life.options.onClear?.();
    };

    attr(el, 'data-live', '');
    if (button)
      on(button, 'click', () => {
        control.focus();
        clear();
      });
    on(control, 'keydown', (e) => {
      if (e.key !== 'Escape' || e.isComposing || control.value === '' || isLocked()) return;
      e.preventDefault();
      e.stopPropagation();
      clear();
    });
    const watch = new MutationObserver(update);
    watch.observe(control, { attributes: true, attributeFilter: ['value', 'disabled', 'readonly'] });
    undo(() => watch.disconnect());
    watchValue(life, control, update);
    update();

    return { own: { control, clear } };
  });
}

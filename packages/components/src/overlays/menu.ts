import { float, keepTrigger } from './float';
import type { Float, FloatOptions } from './float';
import { widget } from '../shared/widget';

export interface MenuOptions extends FloatOptions {
  check?: boolean | undefined;
}

export interface Menu extends Float<MenuOptions> {}

const SPEC = { name: 'menu', expected: 'an HTML element', accepts: () => true };
const ITEM = '[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]';
const PAUSE = 500;

export function menu(target: HTMLElement | string, options?: MenuOptions): Menu {
  return widget<HTMLElement, MenuOptions, Menu>(SPEC, target, options, (life) => {
    const { el, attr, on } = life;
    let end = 'first';
    let staying = false;
    let typed = '';
    let timer = 0;

    const prepare = () => {
      for (const item of el.querySelectorAll<HTMLElement>('[data-part="item"]')) {
        if (!item.hasAttribute('role')) attr(item, 'role', 'menuitem');
        if (item.getAttribute('role') !== 'menuitem' && !item.hasAttribute('aria-checked'))
          attr(item, 'aria-checked', 'false');
        attr(item, 'tabindex', '-1');
        if (item.localName === 'button' && !item.hasAttribute('type')) attr(item, 'type', 'button');
      }
    };
    const items = () =>
      [...el.querySelectorAll<HTMLElement>(ITEM)].filter(
        (item) => !item.matches(':disabled') && item.getClientRects().length > 0,
      );
    const itemOf = (node: EventTarget | null) => (node as Element | null)?.closest<HTMLElement>(ITEM) ?? null;
    const isOff = (item: HTMLElement) => item.getAttribute('aria-disabled') === 'true';

    prepare();
    attr(el, 'role', 'menu');
    const own = float(life, 'start', () => {
      prepare();
      typed = '';
      const list = items();
      (end === 'last' ? list.at(-1) : list[0])?.focus({ preventScroll: true });
      end = 'first';
    });
    const { trigger } = own;
    if (trigger) {
      attr(trigger, 'aria-haspopup', 'menu');
      if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
        if (!trigger.id) attr(trigger, 'id', `${life.id}-trigger`);
        attr(el, 'aria-labelledby', trigger.getAttribute('aria-labelledby') ?? trigger.id);
      }
      on(trigger, 'keydown', (e) => {
        if (own.isOpen || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        end = e.key === 'ArrowUp' ? 'last' : 'first';
        own.open();
      });
    }

    const search = (key: string, list: HTMLElement[], at: number) => {
      clearTimeout(timer);
      timer = window.setTimeout(() => (typed = ''), PAUSE);
      typed += key.toLowerCase();
      const same = [...typed].every((one) => one === typed[0]);
      const wanted = same ? typed[0]! : typed;
      const from = same ? at + 1 : Math.max(0, at);
      const found = [...list.slice(from), ...list.slice(0, from)].find((item) =>
        item.textContent.trim().toLowerCase().startsWith(wanted),
      );
      found?.focus();
    };
    life.undo(() => clearTimeout(timer));

    on(el, 'keydown', (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Tab') return own.close();
      const item = itemOf(e.target);
      const list = items();
      const at = item ? list.indexOf(item) : -1;
      if (e.key === 'Enter' || (e.key === ' ' && !typed)) {
        if (!item) return;
        e.preventDefault();
        if (e.repeat) return;
        staying = e.key === ' ' && item.getAttribute('role') !== 'menuitem';
        item.click();
        staying = false;
        return;
      }
      const to =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? list.length - 1
            : e.key === 'ArrowDown'
              ? at + 1
              : e.key === 'ArrowUp'
                ? Math.max(at, 0) - 1
                : null;
      if (to !== null && list.length) {
        e.preventDefault();
        list[(to + list.length) % list.length]!.focus();
      } else if (e.key.length === 1) {
        e.preventDefault();
        search(e.key, list, at);
      }
    });
    on(el, 'keyup', (e) => {
      if (e.key === ' ' && itemOf(e.target)) e.preventDefault();
    });
    on(el, 'pointermove', (e) => {
      const item = itemOf(e.target);
      if (e.pointerType === 'mouse' && item && item !== el.ownerDocument.activeElement)
        item.focus({ preventScroll: true });
    });
    on(
      el,
      'click',
      (e) => {
        const item = itemOf(e.target);
        if (!item) return;
        if (isOff(item)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        const role = item.getAttribute('role');
        if (life.options.check === false || role === 'menuitem') return;
        if (role === 'menuitemcheckbox')
          item.setAttribute('aria-checked', String(item.getAttribute('aria-checked') !== 'true'));
        else
          for (const one of (item.closest('[role="group"]') ?? el).querySelectorAll('[role="menuitemradio"]'))
            one.setAttribute('aria-checked', String(one === item));
      },
      { capture: true },
    );
    on(el, 'click', (e) => {
      if (itemOf(e.target) && !staying) own.close();
    });

    return { own, apply: () => keepTrigger(life, trigger) };
  });
}

import { calm, glide } from '../shared/motion';
import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';

export interface TabsChange {
  id: string;
  from: string;
}

export interface TabsOptions {
  manual?: boolean | undefined;
  onChange?: ((change: TabsChange) => void) | undefined;
}

export interface Tabs extends Widget<HTMLElement, TabsOptions> {
  readonly selected: string;
  select(id: string): void;
}

export interface TabsEvents {
  'tk-change': CustomEvent<TabsChange>;
}

declare global {
  interface HTMLElementEventMap extends TabsEvents {}
}

const SPEC = { name: 'tabs', expected: 'an HTML element', accepts: () => true };
const FOCUSABLE =
  'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,iframe,audio[controls],video[controls],[contenteditable],[tabindex]:not([tabindex="-1"])';
const PEEK = 36;

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return '';
  }
};

export function tabs(target: HTMLElement | string, options?: TabsOptions): Tabs {
  return widget<HTMLElement, TabsOptions, Tabs>(SPEC, target, options, (life) => {
    const { el, id: uid, signal, attr, on } = life;
    const list = el.querySelector<HTMLElement>(':scope>[data-part="list"]');
    const buttons = [...(list?.querySelectorAll<HTMLElement>('[data-part="tab"]') ?? [])];
    const found = [...el.querySelectorAll<HTMLElement>(':scope>[data-part="panel"]')];
    if (!list) return life.fail('needs a child with data-part="list"');
    if (!buttons.length) return life.fail('the list has no element with data-part="tab"');
    const items = buttons.map((tab, i) => {
      const named = tab.getAttribute('aria-controls') ?? /^#(.+)/.exec(tab.getAttribute('href') ?? '')?.[1];
      const wanted = named && (decode(named) || named);
      const panel = wanted ? found.find((one) => one.id === wanted) : found[i];
      if (panel) return { tab, panel };
      const name = `tab "${tab.textContent.trim()}"`;
      return life.fail(
        wanted ? `${name} points to "${wanted}", but there is no panel with that id` : `${name} has no panel`,
      );
    });
    const vertical = el.hasAttribute('data-vertical');
    const enabled = (tab: HTMLElement) => !tab.matches(':disabled,[aria-disabled="true"]');
    const inPanel = (id: string) => {
      const place = id ? el.ownerDocument.getElementById(id) : null;
      return place ? items.find(({ tab, panel }) => enabled(tab) && panel.contains(place)) : undefined;
    };
    const hash = () => decode(location.hash.slice(1));
    let now =
      inPanel(hash()) ??
      items.find(({ tab }) => tab.hasAttribute('data-selected') || tab.getAttribute('aria-selected') === 'true') ??
      items.find(({ tab }) => enabled(tab)) ??
      items[0]!;

    const marker = el.ownerDocument.createElement('span');
    marker.setAttribute('data-part', 'marker');
    marker.setAttribute('aria-hidden', 'true');
    const move = glide(el, [0, 0, 0, 0], ([left, right, top, bottom]) => {
      marker.style.left = `${left}px`;
      marker.style.top = `${top}px`;
      marker.style.width = `${Math.max(0, right! - left!)}px`;
      marker.style.height = `${Math.max(0, bottom! - top!)}px`;
    });
    const place = () => {
      const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h } = now.tab;
      return [x, x + w, y, y + h];
    };
    const reveal = (tab: HTMLElement, smooth: boolean) => {
      const start = tab.offsetLeft - PEEK;
      const end = tab.offsetLeft + tab.offsetWidth + PEEK - list.clientWidth;
      const left = list.scrollLeft > start ? start : list.scrollLeft < end ? end : null;
      if (left !== null)
        list.scrollTo({
          left,
          behavior: smooth && !calm() ? 'smooth' : 'instant',
        });
    };

    const render = () => {
      for (const { tab, panel } of items) {
        const on = tab === now.tab;
        attr(tab, 'aria-selected', String(on));
        attr(tab, 'tabindex', on ? '0' : '-1');
        attr(panel, 'hidden', on ? null : 'until-found');
      }
      attr(now.panel, 'tabindex', now.panel.querySelector(FOCUSABLE) ? null : '0');
    };
    const apply = (next: (typeof items)[number]) => {
      now = next;
      render();
      move.to(place());
      reveal(now.tab, true);
    };
    const change = (next: (typeof items)[number]): boolean => {
      if (next === now) return true;
      const detail: TabsChange = { id: next.panel.id, from: now.panel.id };
      if (!el.dispatchEvent(new CustomEvent('tk-change', { bubbles: true, cancelable: true, detail }))) return false;
      apply(next);
      life.options.onChange?.({ ...detail });
      return true;
    };

    attr(list, 'role', 'tablist');
    if (vertical) attr(list, 'aria-orientation', 'vertical');
    items.forEach(({ tab, panel }, i) => {
      if (!panel.id) attr(panel, 'id', `${uid}-panel-${i + 1}`);
      if (!tab.id) attr(tab, 'id', `${uid}-tab-${i + 1}`);
      attr(tab, 'role', 'tab');
      attr(tab, 'aria-controls', panel.id);
      if (tab.tagName === 'BUTTON') attr(tab, 'type', 'button');
      attr(panel, 'role', 'tabpanel');
      attr(panel, 'aria-labelledby', tab.id);
    });
    list.append(marker);
    life.undo(() => {
      move.stop();
      marker.remove();
    });
    attr(el, 'data-live', '');
    render();
    move.jump(place());
    reveal(now.tab, false);

    const itemOf = (node: EventTarget | null) => items.find(({ tab }) => tab.contains(node as Node | null));

    on(list, 'click', (e) => {
      const item = itemOf(e.target);
      if (!item || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (enabled(item.tab)) change(item);
    });
    on(list, 'keydown', (e) => {
      const item = itemOf(e.target);
      if (!item || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === ' ' && item.tab.tagName !== 'BUTTON') {
        e.preventDefault();
        item.tab.click();
        return;
      }
      const rtl = getComputedStyle(list).direction === 'rtl';
      const [back, forward] = vertical
        ? ['ArrowUp', 'ArrowDown']
        : rtl
          ? ['ArrowRight', 'ArrowLeft']
          : ['ArrowLeft', 'ArrowRight'];
      const open = items.filter(({ tab }) => enabled(tab));
      const at = open.indexOf(item);
      const to =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? open.length - 1
            : e.key === back
              ? at - 1
              : e.key === forward
                ? at + 1
                : null;
      if (to === null || !open.length) return;
      e.preventDefault();
      const next = open[(to + open.length) % open.length]!;
      next.tab.focus({ preventScroll: true });
      if (!life.options.manual) change(next);
    });
    on(list, 'focusin', (e) => {
      const item = itemOf(e.target);
      if (!item) return;
      for (const { tab } of items) attr(tab, 'tabindex', tab === item.tab ? '0' : '-1');
      reveal(item.tab, true);
    });
    on(list, 'focusout', (e) => {
      if (list.contains(e.relatedTarget as Node | null)) return;
      for (const { tab } of items) attr(tab, 'tabindex', tab === now.tab ? '0' : '-1');
    });
    for (const item of items) {
      on(item.panel, 'beforematch', () => {
        if (!change(item)) requestAnimationFrame(() => !signal.aborted && render());
      });
    }
    on(window, 'hashchange', () => {
      const item = inPanel(hash());
      if (!item || item === now || !change(item)) return;
      el.ownerDocument.getElementById(hash())?.scrollIntoView();
    });

    const measure = () =>
      `${list.clientWidth} ${items.map(({ tab }) => `${tab.offsetWidth}x${tab.offsetHeight}`).join()}`;
    let size = measure();
    const watch = new ResizeObserver(() => {
      const next = measure();
      if (next === size) return;
      size = next;
      move.jump(place());
      reveal(now.tab, false);
    });
    watch.observe(list);
    for (const { tab } of items) watch.observe(tab);

    life.undo(() => watch.disconnect());

    return {
      own: {
        get selected() {
          return now.panel.id;
        },
        select(id) {
          if (signal.aborted) return;
          const next = items.find(({ panel }) => panel.id === id);
          if (!next) return life.fail(`there is no panel with the id "${id}"`);
          if (next !== now) apply(next);
        },
      },
    };
  });
}

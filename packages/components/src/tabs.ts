import { glide } from './glide';
import { keep } from './keep';

export interface TabsOptions {
  manual?: boolean;
  onChange?: (id: string) => void;
}

export interface Tabs {
  readonly element: HTMLElement;
  readonly selected: string;
  select(id: string): void;
  destroy(): void;
}

export interface TabsChange {
  id: string;
  from: string;
}

const known = new WeakMap<HTMLElement, Tabs>();
const FOCUSABLE =
  'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,iframe,audio[controls],video[controls],[contenteditable],[tabindex]:not([tabindex="-1"])';
const PEEK = 36;
let count = 0;

export function tabs(el: HTMLElement, options: TabsOptions = {}): Tabs {
  const same = known.get(el);
  if (same) return same;

  const list = el.querySelector<HTMLElement>(':scope>[data-part="list"]');
  const buttons = [...(list?.querySelectorAll<HTMLElement>('[data-part="tab"]') ?? [])];
  const found = [...el.querySelectorAll<HTMLElement>(':scope>[data-part="panel"]')];
  const target = (tab: HTMLElement) =>
    tab.getAttribute('aria-controls') ?? /^#(.+)/.exec(tab.getAttribute('href') ?? '')?.[1];
  const panels = buttons.map((tab, i) => {
    const id = target(tab);
    return id ? found.find((panel) => panel.id === decodeURIComponent(id)) : found[i];
  });
  if (!list || !buttons.length || panels.some((panel) => !panel))
    throw new Error('tiles-kit: tabs need a list and one panel for every tab');

  const { manual = false, onChange } = options;
  const uid = `tk-tabs-${++count}`;
  const vertical = el.hasAttribute('data-vertical');
  const off = new AbortController();
  const signal = off.signal;
  const items = buttons.map((tab, i) => ({ tab, panel: panels[i]! }));
  const restore = [
    keep(el, 'data-live'),
    keep(list, 'role', 'aria-orientation'),
    ...items.flatMap(({ tab, panel }) => [
      keep(
        tab,
        'id',
        'role',
        'aria-selected',
        'aria-controls',
        'tabindex',
        ...(tab.tagName === 'BUTTON' ? ['type'] : []),
      ),
      keep(panel, 'id', 'role', 'aria-labelledby', 'tabindex', 'hidden'),
    ]),
  ];

  const enabled = (tab: HTMLElement) => !tab.matches(':disabled,[aria-disabled="true"]');
  const inPanel = (id: string) => {
    const place = id ? el.ownerDocument.getElementById(id) : null;
    return place ? items.find(({ tab, panel }) => enabled(tab) && panel.contains(place)) : undefined;
  };
  const hash = () => {
    try {
      return decodeURIComponent(location.hash.slice(1));
    } catch {
      return '';
    }
  };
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
        behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant',
      });
  };

  const render = () => {
    for (const { tab, panel } of items) {
      const on = tab === now.tab;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', 'until-found');
    }
    if (now.panel.querySelector(FOCUSABLE)) now.panel.removeAttribute('tabindex');
    else now.panel.tabIndex = 0;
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
    onChange?.(next.panel.id);
    return true;
  };

  list.setAttribute('role', 'tablist');
  if (vertical) list.setAttribute('aria-orientation', 'vertical');
  items.forEach(({ tab, panel }, i) => {
    panel.id ||= `${uid}-panel-${i + 1}`;
    tab.id ||= `${uid}-tab-${i + 1}`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    if (tab.tagName === 'BUTTON') tab.setAttribute('type', 'button');
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
  });
  list.append(marker);
  el.setAttribute('data-live', '');
  render();
  move.jump(place());
  reveal(now.tab, false);

  const itemOf = (node: EventTarget | null) => items.find(({ tab }) => tab.contains(node as Node | null));

  list.addEventListener(
    'click',
    (e) => {
      const item = itemOf(e.target);
      if (!item || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (enabled(item.tab)) change(item);
    },
    { signal },
  );
  list.addEventListener(
    'keydown',
    (e) => {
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
      if (!manual) change(next);
    },
    { signal },
  );
  list.addEventListener(
    'focusin',
    (e) => {
      const item = itemOf(e.target);
      if (!item) return;
      for (const { tab } of items) tab.tabIndex = tab === item.tab ? 0 : -1;
      reveal(item.tab, true);
    },
    { signal },
  );
  list.addEventListener(
    'focusout',
    (e) => {
      if (list.contains(e.relatedTarget as Node | null)) return;
      for (const { tab } of items) tab.tabIndex = tab === now.tab ? 0 : -1;
    },
    { signal },
  );
  for (const item of items) {
    item.panel.addEventListener(
      'beforematch',
      () => {
        if (!change(item)) requestAnimationFrame(() => !signal.aborted && render());
      },
      { signal },
    );
  }
  addEventListener(
    'hashchange',
    () => {
      const item = inPanel(hash());
      if (!item || item === now || !change(item)) return;
      el.ownerDocument.getElementById(hash())?.scrollIntoView();
    },
    { signal },
  );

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

  const api: Tabs = {
    element: el,
    get selected() {
      return now.panel.id;
    },
    select(id) {
      const next = items.find(({ panel }) => panel.id === id);
      if (!next) throw new Error(`tiles-kit: there is no tab panel with the id "${id}"`);
      if (!signal.aborted && next !== now) apply(next);
    },
    destroy() {
      if (signal.aborted) return;
      off.abort();
      watch.disconnect();
      move.stop();
      marker.remove();
      for (const back of restore) back();
      known.delete(el);
    },
  };
  known.set(el, api);
  return api;
}

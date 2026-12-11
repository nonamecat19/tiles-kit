import { keep } from './keep';

export interface TooltipOptions {
  trigger?: HTMLElement;
  label?: boolean;
  delay?: number;
}

export interface Tooltip {
  readonly element: HTMLElement;
  readonly trigger: HTMLElement;
  readonly isOpen: boolean;
  show(): void;
  hide(): void;
  destroy(): void;
}

type Side = 'top' | 'bottom' | 'left' | 'right';

const known = new WeakMap<HTMLElement, Tooltip>();
const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const GAP = 8;
const GRACE = 300;
const WARM = 400;
let count = 0;
let current: Tooltip | null = null;
let lastHidden = -Infinity;

export function tooltip(el: HTMLElement, options: TooltipOptions = {}): Tooltip {
  const same = known.get(el);
  if (same) return same;

  const doc = el.ownerDocument;
  const scope = el.getRootNode() as Document | ShadowRoot;
  const id = el.id || `tk-tooltip-${++count}`;
  const refers = (node: Element, name: string) => (node.getAttribute(name) ?? '').split(/\s+/).includes(id);
  const trigger =
    options.trigger ??
    [...scope.querySelectorAll<HTMLElement>('[aria-describedby],[aria-labelledby]')].find(
      (node) => refers(node, 'aria-describedby') || refers(node, 'aria-labelledby'),
    );
  if (!trigger)
    throw new Error(
      'tiles-kit: a tooltip needs a trigger with aria-describedby or aria-labelledby, or the trigger option',
    );

  const { delay = 500, label = false } = options;
  const off = new AbortController();
  const signal = off.signal;
  const restore = [keep(el, 'id', 'role', 'popover', 'style'), keep(trigger, 'aria-describedby', 'aria-labelledby')];
  const anchor = `--tk-tooltip-${++count}`;
  const anchorBefore = trigger.style.getPropertyValue('anchor-name');
  const unstyled = !trigger.hasAttribute('style');

  el.id = id;
  el.setAttribute('role', 'tooltip');
  if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual');
  if (!refers(trigger, 'aria-describedby') && !refers(trigger, 'aria-labelledby')) {
    const name = label ? 'aria-labelledby' : 'aria-describedby';
    trigger.setAttribute(name, [trigger.getAttribute(name), id].filter(Boolean).join(' '));
  }
  trigger.style.setProperty('anchor-name', [anchorBefore, anchor].filter((name) => name && name !== 'none').join(', '));
  el.style.setProperty('position-anchor', anchor);

  let timer = 0;
  let frame = 0;
  let open = false;
  let pressed = false;
  let own = false;
  let session: AbortController | null = null;

  const wait = (run: () => void, ms: number) => {
    clearTimeout(timer);
    timer = window.setTimeout(run, ms);
  };
  const near = () => {
    const t = trigger.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    const x = Math.max(t.left - b.right, b.left - t.right, 0);
    const y = Math.max(t.top - b.bottom, b.top - t.bottom, 0);
    const beside = /^(start|end)$/.test(el.dataset['side'] ?? '');
    const inside =
      b.left >= 0 && b.top >= 0 && b.right <= doc.documentElement.clientWidth + 1 && b.bottom <= innerHeight + 1;
    const middle = y > 0 ? t.left + t.width / 2 : t.top + t.height / 2;
    const [from, to] = y > 0 ? [b.left, b.right] : [b.top, b.bottom];
    return (
      Math.hypot(x, y) <= GAP + 4 &&
      Math.max(x, y) >= GAP / 2 &&
      middle >= from - 1 &&
      middle <= to + 1 &&
      inside &&
      (y > 0 || beside)
    );
  };
  const place = () => {
    own = true;
    el.style.setProperty('position-area', 'none');
    el.style.setProperty('position-try-fallbacks', 'none');
    el.style.setProperty('position-visibility', 'always');
    el.style.margin = '0';
    const t = trigger.getBoundingClientRect();
    const wide = doc.documentElement.clientWidth;
    const { offsetWidth: w, offsetHeight: h } = el;
    const rtl = getComputedStyle(trigger).direction === 'rtl';
    const wish = el.dataset['side'];
    const first: Side =
      wish === 'bottom'
        ? 'bottom'
        : wish === 'start'
          ? rtl
            ? 'right'
            : 'left'
          : wish === 'end'
            ? rtl
              ? 'left'
              : 'right'
            : 'top';
    const room: Record<Side, number> = {
      top: t.top - h,
      bottom: innerHeight - t.bottom - h,
      left: t.left - w,
      right: wide - t.right - w,
    };
    const side = [first, OPPOSITE[first], 'top' as const, 'bottom' as const].find((s) => room[s] >= GAP * 2) ?? first;
    const clamp = (v: number, size: number, limit: number) => Math.max(GAP, Math.min(v, limit - size - GAP));
    const across = side === 'top' || side === 'bottom';
    const left = across
      ? clamp(t.left + (t.width - w) / 2, w, wide)
      : side === 'left'
        ? t.left - w - GAP
        : t.right + GAP;
    const top = across
      ? side === 'top'
        ? t.top - h - GAP
        : t.bottom + GAP
      : clamp(t.top + (t.height - h) / 2, h, innerHeight);
    el.style.inset = `${top}px auto auto ${left}px`;
  };
  const unplace = () => {
    own = false;
    for (const name of ['position-area', 'position-try-fallbacks', 'position-visibility', 'margin', 'inset'])
      el.style.removeProperty(name);
  };
  const follow = () => {
    if (!open) return;
    const t = trigger.getBoundingClientRect();
    const away =
      !trigger.isConnected ||
      (t.width === 0 && t.height === 0) ||
      t.bottom < 0 ||
      t.right < 0 ||
      t.top > innerHeight ||
      t.left > innerWidth;
    if (away) return api.hide();
    if (own || !near()) place();
    frame = requestAnimationFrame(follow);
  };
  const focused = () => trigger.matches(':focus-visible') && !pressed;
  const leave = () =>
    wait(() => {
      if (!focused()) api.hide();
    }, GRACE);
  const ended = () => {
    if (!open) return;
    open = false;
    cancelAnimationFrame(frame);
    session?.abort();
    session = null;
    lastHidden = performance.now();
    if (current === api) current = null;
    unplace();
  };

  const api: Tooltip = {
    element: el,
    trigger,
    get isOpen() {
      return open;
    },
    show() {
      clearTimeout(timer);
      if (open || signal.aborted || !el.isConnected || !trigger.isConnected) return;
      current?.hide();
      open = true;
      current = api;
      el.showPopover();
      session = new AbortController();
      doc.addEventListener(
        'keydown',
        (e) => {
          if (e.key !== 'Escape') return;
          e.preventDefault();
          e.stopPropagation();
          api.hide();
        },
        { capture: true, signal: session.signal },
      );
      follow();
    },
    hide() {
      clearTimeout(timer);
      if (!open) return;
      ended();
      if (el.matches(':popover-open')) el.hidePopover();
    },
    destroy() {
      if (signal.aborted) return;
      api.hide();
      off.abort();
      for (const back of restore) back();
      if (anchorBefore) trigger.style.setProperty('anchor-name', anchorBefore);
      else trigger.style.removeProperty('anchor-name');
      if (unstyled && !trigger.getAttribute('style')) trigger.removeAttribute('style');
      known.delete(el);
    },
  };

  trigger.addEventListener(
    'pointerenter',
    (e) => {
      if (e.pointerType === 'touch') return;
      pressed = false;
      const warm = current !== null || performance.now() - lastHidden < WARM;
      if (warm) api.show();
      else if (open) clearTimeout(timer);
      else wait(api.show, delay);
    },
    { signal },
  );
  trigger.addEventListener(
    'pointerleave',
    () => {
      pressed = false;
      if (open) leave();
      else clearTimeout(timer);
    },
    { signal },
  );
  el.addEventListener('pointerenter', () => clearTimeout(timer), { signal });
  el.addEventListener('pointerleave', leave, { signal });
  trigger.addEventListener(
    'pointerdown',
    () => {
      pressed = true;
      api.hide();
    },
    { signal },
  );
  trigger.addEventListener('click', api.hide, { signal });
  trigger.addEventListener(
    'focus',
    () => {
      if (focused()) api.show();
    },
    { signal },
  );
  trigger.addEventListener(
    'blur',
    () => {
      if (!trigger.matches(':hover') && !el.matches(':hover')) api.hide();
    },
    { signal },
  );
  el.addEventListener(
    'toggle',
    (e) => {
      if ((e as ToggleEvent).newState === 'closed' && !el.matches(':popover-open')) ended();
    },
    { signal },
  );

  known.set(el, api);
  return api;
}

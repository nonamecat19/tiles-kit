import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';

export interface TooltipOptions {
  trigger?: HTMLElement | undefined;
  label?: boolean | undefined;
  delay?: number | undefined;
}

export interface Tooltip extends Widget<HTMLElement, TooltipOptions> {
  readonly trigger: HTMLElement;
  readonly isOpen: boolean;
  show(): void;
  hide(): void;
}

type Side = 'top' | 'bottom' | 'left' | 'right';

type Shown = Pick<Tooltip, 'hide'>;

const SPEC = { name: 'tooltip', expected: 'an HTML element', accepts: () => true };
const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const GAP = 8;
const GRACE = 300;
const WARM = 400;
let current: Shown | null = null;
let lastHidden = -Infinity;

export function tooltip(target: HTMLElement | string, options?: TooltipOptions): Tooltip {
  return widget<HTMLElement, TooltipOptions, Tooltip>(SPEC, target, options, (life) => {
    const { el, signal, attr, on } = life;
    const doc = el.ownerDocument;
    const scope = el.getRootNode() as Document | ShadowRoot;
    const id = el.id || life.id;
    const refers = (node: Element, name: string) => (node.getAttribute(name) ?? '').split(/\s+/).includes(id);
    const trigger =
      life.options.trigger ??
      [...scope.querySelectorAll<HTMLElement>('[aria-describedby],[aria-labelledby]')].find(
        (node) => refers(node, 'aria-describedby') || refers(node, 'aria-labelledby'),
      );
    if (!trigger)
      return life.fail('needs a trigger with aria-describedby or aria-labelledby that names it, or the trigger option');

    const anchor = `--${life.id}`;
    const anchorBefore = trigger.style.getPropertyValue('anchor-name');
    const linked = refers(trigger, 'aria-describedby') || refers(trigger, 'aria-labelledby');
    const connect = () => {
      if (linked) return;
      const [wanted, other] = life.options.label
        ? (['aria-labelledby', 'aria-describedby'] as const)
        : (['aria-describedby', 'aria-labelledby'] as const);
      life.unrefer(trigger, other, id);
      life.refer(trigger, wanted, id);
    };

    attr(el, 'id', id);
    attr(el, 'role', 'tooltip');
    if (!el.hasAttribute('popover')) attr(el, 'popover', 'manual');
    attr(el, 'style', el.getAttribute('style'));
    connect();
    life.style(trigger, 'anchor-name', [anchorBefore, anchor].filter((name) => name && name !== 'none').join(', '));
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
      if (away) return hide();
      if (own || !near()) place();
      frame = requestAnimationFrame(follow);
    };
    const focused = () => trigger.matches(':focus-visible') && !pressed;
    const leave = () =>
      wait(() => {
        if (!focused()) hide();
      }, GRACE);
    const ended = () => {
      if (!open) return;
      open = false;
      cancelAnimationFrame(frame);
      session?.abort();
      session = null;
      lastHidden = performance.now();
      if (current === shown) current = null;
      unplace();
    };

    const hide = () => {
      clearTimeout(timer);
      if (!open) return;
      ended();
      if (el.matches(':popover-open')) el.hidePopover();
    };
    const shown: Shown = { hide };
    const show = () => {
      clearTimeout(timer);
      if (open || signal.aborted || !el.isConnected || !trigger.isConnected) return;
      current?.hide();
      open = true;
      current = shown;
      el.showPopover();
      session = new AbortController();
      doc.addEventListener(
        'keydown',
        (e) => {
          if (e.key !== 'Escape') return;
          e.preventDefault();
          e.stopPropagation();
          hide();
        },
        { capture: true, signal: session.signal },
      );
      follow();
    };
    life.undo(hide);

    on(trigger, 'pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      pressed = false;
      const warm = current !== null || performance.now() - lastHidden < WARM;
      if (warm) show();
      else if (open) clearTimeout(timer);
      else wait(show, life.options.delay ?? 500);
    });
    on(trigger, 'pointerleave', () => {
      pressed = false;
      if (open) leave();
      else clearTimeout(timer);
    });
    on(el, 'pointerenter', () => clearTimeout(timer));
    on(el, 'pointerleave', leave);
    on(trigger, 'pointerdown', () => {
      pressed = true;
      hide();
    });
    on(trigger, 'click', hide);
    on(trigger, 'focus', () => {
      if (focused()) show();
    });
    on(trigger, 'blur', () => {
      if (!trigger.matches(':hover') && !el.matches(':hover')) hide();
    });
    on(el, 'toggle', (e) => {
      if ((e as ToggleEvent).newState === 'closed' && !el.matches(':popover-open')) ended();
    });

    return {
      own: {
        trigger,
        get isOpen() {
          return open;
        },
        show,
        hide,
      },
      apply() {
        const next = life.options.trigger;
        if (next && next !== trigger) life.fail('the trigger is fixed; destroy the tooltip and make a new one');
        connect();
      },
    };
  });
}

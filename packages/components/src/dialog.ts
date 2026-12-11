import { ghost } from './ghost';
import { grow, progress, readMotion } from './grow';
import type { Shape } from './grow';

export interface DialogOptions {
  dismiss?: boolean;
}

export interface Dialog {
  readonly element: HTMLDialogElement;
  readonly isOpen: boolean;
  open(from?: Element | null): void;
  close(value?: string): Promise<void>;
  destroy(): void;
}

const dialogs = new WeakMap<HTMLDialogElement, Dialog>();
const EDGE = 6;
let count = 0;

const ramp = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));

const shapeOf = (el: Element): Shape => {
  const box = el.getBoundingClientRect();
  const corner = getComputedStyle(el).borderTopLeftRadius;
  const radius = (parseFloat(corner) || 0) * (corner.endsWith('%') ? Math.min(box.width, box.height) / 100 : 1);
  return {
    left: box.left,
    top: box.top,
    right: box.right,
    bottom: box.bottom,
    radius: Math.min(radius, box.width / 2, box.height / 2),
  };
};

export function dialog(el: HTMLDialogElement, options: DialogOptions = {}): Dialog {
  const known = dialogs.get(el);
  if (known) return known;

  const { dismiss = true } = options;
  const doc = el.ownerDocument;
  const off = new AbortController();
  const signal = off.signal;
  let source: Element | null = null;
  let running: Animation[] = [];
  let closing: Promise<void> | null = null;
  let named = false;
  let flight: HTMLElement | null = null;
  let hidden: Animation | null = null;

  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = () => {
    hidden?.cancel();
    hidden = null;
  };
  const stop = () => {
    for (const a of running) a.cancel();
    running = [];
    flight?.remove();
    flight = null;
    el.removeAttribute('data-moving');
  };

  const play = (showing: boolean, now?: Shape, shadow?: string): Promise<unknown> => {
    show();
    const css = getComputedStyle(el);
    const motion = readMotion(css);
    const full = shapeOf(el);
    const from = visible(source) ? source : null;
    const rest = from
      ? shapeOf(from)
      : {
          left: full.left + 24,
          top: full.top + 24,
          right: full.right - 24,
          bottom: full.bottom - 24,
          radius: full.radius,
        };
    const start = now ?? rest;
    const aim = showing ? full : rest;
    const frames = grow(start, aim, showing ? motion : { ...motion, stiff: motion.stiff * 2, damp: 1 }).map((f) => ({
      left: Math.max(f.left, Math.min(EDGE, start.left, aim.left)),
      top: Math.max(f.top, Math.min(EDGE, start.top, aim.top)),
      right: Math.min(f.right, Math.max(doc.documentElement.clientWidth - EDGE, start.right, aim.right)),
      bottom: Math.min(f.bottom, Math.max(innerHeight - EDGE, start.bottom, aim.bottom)),
      radius: f.radius,
    }));
    const duration = ((frames.length - 1) * 1000) / 60;
    const timing: KeyframeAnimationOptions = { duration, fill: 'both' };
    const easing = motion.quant ? 'step-end' : 'linear';
    const parts = frames.map((f) => ({
      width: Math.max(1, f.right - f.left),
      height: Math.max(1, f.bottom - f.top),
      p: progress(f, rest, full),
    }));
    const own = css.filter;
    const bare = from ? getComputedStyle(from).filter : 'none';
    const panel = el.querySelector<HTMLElement>(':scope > [data-part="panel"]');
    const scrolls =
      panel !== null && (panel.scrollHeight > panel.clientHeight || panel.scrollWidth > panel.clientWidth);
    flight = ghost(el, from);
    el.setAttribute('data-moving', '');
    el.append(flight);
    const wide = full.right - full.left;
    const high = full.bottom - full.top;
    const fit = (f: { width: number; height: number }) =>
      scrolls ? Math.min(1, f.width / wide) : Math.min(1, (f.width / wide) * 1.02, (f.height / high) * 1.02);
    const move = el.animate(
      frames.map((f, i) => ({
        inset: 'auto',
        margin: '0',
        left: `${f.left}px`,
        top: `${f.top}px`,
        width: `${parts[i]!.width}px`,
        height: `${parts[i]!.height}px`,
        borderRadius: `${f.radius}px`,
        '--_veil': String(ramp(parts[i]!.p, 0, 0.9)),
        '--_skin': String(ramp(parts[i]!.p, 0, 0.42)),
        '--_see': String(ramp(parts[i]!.p, 0.45, 0.85)),
        '--_high': `${scrolls ? Math.min(high, parts[i]!.height / fit(parts[i]!)) : high}px`,
        '--_fit': fit(parts[i]!) < 1 ? String(fit(parts[i]!)) : 'none',
        '--_label': String(
          Math.min(1, parts[i]!.width / (rest.right - rest.left), parts[i]!.height / (rest.bottom - rest.top)),
        ),
        easing,
      })),
      timing,
    );
    running = [move];
    const met = Math.max(
      1,
      parts.findIndex(({ p }) => (showing ? p >= 0.5 : p <= 0.05)),
    );
    running.push(
      el.animate(
        [
          { filter: shadow ?? (showing ? bare : own) },
          { filter: showing ? own : bare, offset: met / (parts.length - 1) },
          { filter: showing ? own : bare },
        ],
        timing,
      ),
    );
    if (from) hidden = from.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'both' });
    if (panel) {
      const held = {
        width: `${wide}px`,
        left: `calc(50% - ${wide / 2}px)`,
        overflow: scrolls ? 'auto' : 'hidden',
        borderRadius: `${full.radius}px`,
      };
      running.push(panel.animate([held, held], timing));
    }
    return move.finished.catch(() => undefined);
  };

  const visible = (node: Element | null): node is Element => {
    if (!node?.isConnected) return false;
    const box = node.getBoundingClientRect();
    return box.width > 0 && box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
  };

  const settle = (done: Promise<unknown>) => {
    const first = running[0];
    void done.then(() => {
      if (running[0] === first) stop();
    });
  };

  const api: Dialog = {
    element: el,
    get isOpen() {
      return el.open && closing === null;
    },
    open(from = null) {
      if (signal.aborted || (el.open && !closing)) return;
      if (closing) {
        const now = shapeOf(el);
        const shadow = getComputedStyle(el).filter;
        stop();
        closing = null;
        el.removeAttribute('data-closing');
        if (from && !el.contains(from)) source = from;
        settle(play(true, now, shadow));
        return;
      }
      source = from;
      if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
        const title = el.querySelector<HTMLElement>('[data-part="title"],h1,h2,h3');
        if (title) {
          title.id ||= `tk-dialog-${++count}`;
          el.setAttribute('aria-labelledby', title.id);
          named = true;
        }
      }
      const root = doc.documentElement;
      const bar = innerWidth - root.clientWidth;
      if (bar > 0 && !getComputedStyle(root).scrollbarGutter?.includes('stable'))
        root.style.setProperty('--tk-scrollbar', `${bar}px`);
      el.showModal();
      if (calm()) return;
      settle(play(true));
    },
    close(value) {
      if (closing) return closing;
      if (!el.open) return Promise.resolve();
      if (calm()) {
        stop();
        show();
        el.close(value);
        return Promise.resolve();
      }
      const now = shapeOf(el);
      const shadow = getComputedStyle(el).filter;
      stop();
      el.setAttribute('data-closing', '');
      const token: Promise<void> = play(false, now, shadow).then(() => {
        if (closing !== token) return;
        closing = null;
        el.close(value);
        el.removeAttribute('data-closing');
        stop();
        show();
      });
      closing = token;
      return token;
    },
    destroy() {
      if (signal.aborted) return;
      off.abort();
      closing = null;
      stop();
      show();
      el.removeAttribute('data-closing');
      if (named) el.removeAttribute('aria-labelledby');
      if (el.open) el.close();
      unlock();
      dialogs.delete(el);
    },
  };

  el.addEventListener(
    'command',
    (event) => {
      const e = event as Event & { command: string; source: Element | null };
      if (e.command === 'show-modal') {
        e.preventDefault();
        api.open(e.source);
      } else if (e.command === 'close' || e.command === 'request-close') {
        e.preventDefault();
        void api.close((e.source as HTMLButtonElement | null)?.value || undefined);
      }
    },
    { signal },
  );
  el.addEventListener(
    'cancel',
    (e) => {
      if (e.target !== el) return;
      e.preventDefault();
      void api.close();
    },
    { signal },
  );
  el.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      void api.close();
    },
    { signal },
  );
  el.addEventListener(
    'submit',
    (e) => {
      const form = e.target as HTMLFormElement;
      const button = e.submitter as HTMLButtonElement | null;
      if (e.defaultPrevented || (button?.getAttribute('formmethod') ?? form.getAttribute('method')) !== 'dialog')
        return;
      e.preventDefault();
      void api.close(button?.value || undefined);
    },
    { signal },
  );

  const unlock = () => {
    const root = doc.documentElement;
    if (!root.style.getPropertyValue('--tk-scrollbar') || doc.querySelector('[data-tk="dialog"]:modal')) return;
    root.style.removeProperty('--tk-scrollbar');
    if (root.getAttribute('style') === '') root.removeAttribute('style');
  };
  el.addEventListener(
    'close',
    () => {
      if (el.open) return;
      if (flight || hidden) {
        closing = null;
        el.removeAttribute('data-closing');
        stop();
        show();
      }
      unlock();
      const lost = doc.activeElement === null || doc.activeElement === doc.body;
      if (lost && source instanceof HTMLElement && source.isConnected) source.focus({ preventScroll: true });
    },
    { signal },
  );

  let pressed = false;
  const beside = (e: PointerEvent) => {
    if (e.target !== el) return false;
    const box = el.getBoundingClientRect();
    return e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
  };
  el.addEventListener(
    'pointerdown',
    (e) => {
      pressed = beside(e);
    },
    { signal },
  );
  el.addEventListener(
    'pointerup',
    (e) => {
      if (dismiss && pressed && beside(e)) void api.close();
      pressed = false;
    },
    { signal },
  );

  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    doc.addEventListener(
      'click',
      (e) => {
        const button = (e.target as Element).closest<HTMLButtonElement>('button[commandfor][command]');
        if (!button || button.disabled || button.getAttribute('commandfor') !== el.id) return;
        const command = button.getAttribute('command');
        if (command === 'show-modal') api.open(button);
        else if (command === 'close' || command === 'request-close') void api.close(button.value || undefined);
      },
      { signal },
    );
  }

  dialogs.set(el, api);
  return api;
}

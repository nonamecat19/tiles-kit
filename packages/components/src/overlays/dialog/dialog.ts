import { ghost } from './ghost';
import { flightProgress, grow } from './flight';
import type { Shape } from './flight';
import { nameByTitle } from '../title';
import { calm, readMotion } from '../../shared/motion';
import { widget } from '../../shared/widget';
import type { Widget } from '../../shared/widget';

export interface DialogOptions {
  dismiss?: boolean | undefined;
  locked?: boolean | undefined;
}

export interface Dialog extends Widget<HTMLDialogElement, DialogOptions> {
  readonly isOpen: boolean;
  open(from?: Element | null): void;
  ask(from?: Element | null): Promise<string>;
  close(value?: string): Promise<void>;
}

const SPEC = { name: 'dialog', expected: '<dialog>', accepts: (el: Element) => el.localName === 'dialog' };
const EDGE = 6;
const shown: HTMLDialogElement[] = [];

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

export function dialog(target: HTMLDialogElement | string, options?: DialogOptions): Dialog {
  return widget<HTMLDialogElement, DialogOptions, Dialog>(SPEC, target, options, (life) => {
    const { el, signal, on } = life;
    const doc = el.ownerDocument;
    let source: Element | null = null;
    let running: Animation[] = [];
    let closing: Promise<void> | null = null;
    const asked: ((answer: string) => void)[] = [];
    let flight: HTMLElement | null = null;
    let hidden: Animation | null = null;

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
        p: flightProgress(f, rest, full),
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

    const answer = (value: string) => {
      for (const resolve of asked.splice(0)) resolve(value);
    };

    const own: Omit<Dialog, 'element' | 'set' | 'destroy'> = {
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
          el.returnValue = '';
          el.removeAttribute('data-closing');
          if (from && !el.contains(from)) source = from;
          settle(play(true, now, shadow));
          return;
        }
        answer(el.returnValue);
        el.returnValue = '';
        source = from;
        nameByTitle(life);
        const root = doc.documentElement;
        const bar = innerWidth - root.clientWidth;
        if (bar > 0 && !getComputedStyle(root).scrollbarGutter?.includes('stable'))
          root.style.setProperty('--tk-scrollbar', `${bar}px`);
        el.showModal();
        shown.push(el);
        if (calm()) return;
        settle(play(true));
      },
      ask(from) {
        if (signal.aborted) return Promise.resolve('');
        return new Promise((resolve) => {
          own.open(from);
          asked.push(resolve);
        });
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
    };

    const leave = (value?: string) => {
      if (!life.options.locked) void own.close(value);
    };
    const hasPopover = () => el.querySelector(':is([data-tk="menu"],[data-tk="popover"]):popover-open') !== null;

    on(el, 'command', (event) => {
      const e = event as Event & { command: string; source: Element | null };
      if (e.command === 'show-modal') {
        e.preventDefault();
        own.open(e.source);
      } else if (e.command === 'close' || e.command === 'request-close') {
        e.preventDefault();
        leave((e.source as HTMLButtonElement | null)?.value || undefined);
      }
    });
    on(el, 'cancel', (e) => {
      if (e.target !== el) return;
      e.preventDefault();
      leave();
    });
    on(el, 'keydown', (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || hasPopover()) return;
      e.preventDefault();
      leave();
    });
    on(el, 'submit', (e) => {
      const form = e.target as HTMLFormElement;
      const button = e.submitter as HTMLButtonElement | null;
      if (e.defaultPrevented || (button?.getAttribute('formmethod') ?? form.getAttribute('method')) !== 'dialog')
        return;
      e.preventDefault();
      leave(button?.value || undefined);
    });

    on(doc, 'keydown', (e) => {
      const isLost = e.target === doc.body && shown.filter((one) => one.matches(':modal')).at(-1) === el;
      if (e.key === 'Escape' && isLost && life.options.locked && !hasPopover()) e.preventDefault();
    });

    const forget = () => {
      const at = shown.indexOf(el);
      if (at >= 0) shown.splice(at, 1);
    };
    const unlock = () => {
      const root = doc.documentElement;
      if (!root.style.getPropertyValue('--tk-scrollbar') || doc.querySelector('[data-tk="dialog"]:modal')) return;
      root.style.removeProperty('--tk-scrollbar');
      if (root.getAttribute('style') === '') root.removeAttribute('style');
    };
    on(el, 'close', () => {
      if (el.open) return;
      forget();
      if (flight || hidden) {
        closing = null;
        el.removeAttribute('data-closing');
        stop();
        show();
      }
      unlock();
      const lost = doc.activeElement === null || doc.activeElement === doc.body;
      if (lost && source?.isConnected) (source as HTMLElement).focus?.({ preventScroll: true });
      answer(el.returnValue);
    });

    let pressed = false;
    const beside = (e: PointerEvent) => {
      if (e.target !== el) return false;
      const box = el.getBoundingClientRect();
      return e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
    };
    on(el, 'pointerdown', (e) => {
      pressed = beside(e) && !hasPopover();
    });
    on(el, 'pointerup', (e) => {
      if (life.options.dismiss !== false && pressed && beside(e)) leave();
      pressed = false;
    });

    if (!('commandForElement' in HTMLButtonElement.prototype)) {
      on(doc, 'click', (e) => {
        const button = (e.target as Element).closest<HTMLButtonElement>('button[commandfor][command]');
        if (!button || button.disabled || button.getAttribute('commandfor') !== el.id) return;
        const command = button.getAttribute('command');
        if (command === 'show-modal') own.open(button);
        else if (command === 'close' || command === 'request-close') leave(button.value || undefined);
      });
    }

    life.undo(() => {
      closing = null;
      stop();
      show();
      el.removeAttribute('data-closing');
      const value = el.open ? '' : el.returnValue;
      if (el.open) el.close();
      forget();
      unlock();
      answer(value);
    });
    return { own };
  });
}

import { ledger } from '../shared/ledger';
import { calm, glide } from '../shared/motion';
import type { Glide } from '../shared/motion';
import type { Tone } from '../shared/vocabulary';
import { fault, nextId, resolveTarget } from '../shared/widget';
import type { Widget } from '../shared/widget';

export type NotificationKind = 'info' | 'done' | 'warning' | 'error';
export type NotificationPlace = 'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end';
export type NotificationCloseReason = 'action' | 'close' | 'timeout' | 'clear' | 'destroy';

export interface NotificationAction {
  text: string;
  onClick?: ((event: MouseEvent) => void) | undefined;
}

export interface NotificationMessage {
  title: string;
  text?: string | undefined;
  kind?: NotificationKind | undefined;
  tone?: Tone | undefined;
  actions?: readonly NotificationAction[] | undefined;
  duration?: number | undefined;
  urgent?: boolean | undefined;
  onClose?: ((reason: NotificationCloseReason) => void) | undefined;
}

export interface NotificationHandle {
  close(): void;
  update(message: Partial<NotificationMessage>): void;
}

export interface NotificationsOptions {
  root?: HTMLElement | string | undefined;
  place?: NotificationPlace | undefined;
  max?: number | undefined;
  duration?: number | undefined;
  tone?: Tone | undefined;
  label?: string | undefined;
  closeLabel?: string | undefined;
  words?: Partial<Record<NotificationKind, string>> | undefined;
}

export interface Notifications extends Widget<HTMLElement, NotificationsOptions> {
  show(message: NotificationMessage): NotificationHandle;
  focus(): void;
  clear(): void;
}

interface Item {
  message: NotificationMessage;
  el: HTMLElement;
  left: number;
  y: number;
  move: Glide;
}

const ICONS: Record<NotificationKind | 'close', readonly string[]> = {
  info: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18', 'M12 11v5.500M12 7.500v.01'],
  done: ['M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18', 'M8 12.500l2.800 2.800L16 9.500'],
  warning: ['M12 3.500 2.500 20h19Z', 'M12 10v4.500M12 17.200v.01'],
  error: ['M8.300 3h7.400L21 8.300v7.400L15.700 21H8.300L3 15.700V8.300Z', 'M9 9l6 6M15 9l-6 6'],
  close: ['M6 6l12 12M18 6 6 18'],
};
const WORDS: Record<NotificationKind, string> = {
  info: 'Information',
  done: 'Done',
  warning: 'Warning',
  error: 'Error',
};
const TICK = 100;
const regions = new WeakMap<HTMLElement, Map<NotificationPlace, Notifications>>();

const findRoot = (root: HTMLElement | string) => resolveTarget('notifications', root) as HTMLElement;

export function notifications(options: NotificationsOptions = {}): Notifications {
  const root =
    options.root !== undefined
      ? findRoot(options.root)
      : (document.querySelector<HTMLElement>('[data-theme]') ?? document.body);
  const place = options.place ?? 'bottom-end';
  const same = regions.get(root)?.get(place);
  if (same) return same.set(options);

  const doc = root.ownerDocument;
  let all: NotificationsOptions = { ...options };
  const off = new AbortController();
  const signal = off.signal;
  const { undo, restore } = ledger();
  const edge = place.startsWith('top') ? -1 : 1;
  const shown: Item[] = [];
  const queue: Item[] = [];
  let back: HTMLElement | null = null;
  let clock = 0;
  let last = 0;

  const word = (kind: NotificationKind) => all.words?.[kind] ?? WORDS[kind];
  const caption = () => region.setAttribute('aria-label', all.label ?? 'Notifications');
  const make = (tag: string, part?: string, text?: string) => {
    const node = doc.createElement(tag);
    if (part) node.setAttribute('data-part', part);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const icon = (name: keyof typeof ICONS) => {
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of ICONS[name]) {
      const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      svg.append(path);
    }
    return svg;
  };

  const region = make('section');
  region.setAttribute('data-tk', 'notifications');
  region.setAttribute('data-place', place);
  region.setAttribute('role', 'region');
  caption();
  region.setAttribute('popover', 'manual');
  const live = (role: 'status' | 'alert') => {
    const node = make('div', 'live');
    node.setAttribute('role', role);
    node.setAttribute('aria-atomic', 'false');
    region.append(node);
    return node;
  };
  const polite = live('status');
  const loud = live('alert');

  const topModal = (): HTMLElement => {
    const open = [...doc.querySelectorAll<HTMLElement>('dialog:modal')];
    return open.reverse().find((d) => d.contains(doc.activeElement)) ?? open[0] ?? root;
  };
  const settle = () => {
    if (signal.aborted) return;
    const host = topModal();
    if (region.parentNode === host && region.matches(':popover-open')) return;
    host.append(region);
    const themed = root.closest<HTMLElement>('[data-theme]');
    for (const name of ['data-theme', 'data-mode']) {
      const value = themed && !themed.contains(host) ? themed.getAttribute(name) : null;
      if (value === null) region.removeAttribute(name);
      else region.setAttribute(name, value);
    }
    if (region.isConnected) region.showPopover();
    lost.disconnect();
    if (host !== root) lost.observe(doc, { childList: true, subtree: true });
  };
  const lost = new MutationObserver(() => {
    if (!region.isConnected) settle();
  });
  const modals = new MutationObserver(settle);

  const say = ({ kind, title, text, urgent }: NotificationMessage) => {
    const line = make('p', undefined, [kind && `${word(kind)}: `, title, text && `. ${text}`].filter(Boolean).join(''));
    setTimeout(() => {
      (urgent ? loud : polite).append(line);
      setTimeout(() => line.remove(), 3000);
    }, 100);
  };

  const time = ({ actions, duration = all.duration, title, text = '' }: NotificationMessage) => {
    if (actions?.length || duration === 0) return Infinity;
    return duration ?? Math.max(8000, 3000 + 90 * (title.length + text.length));
  };
  const held = () =>
    doc.hidden ||
    region.querySelector(':focus-visible') !== null ||
    (matchMedia('(hover: hover)').matches && region.matches(':hover'));
  const tick = () => {
    const now = performance.now();
    const passed = Math.min(now - last, 2.5 * TICK);
    last = now;
    if (held()) return;
    for (const item of [...shown]) {
      item.left -= passed;
      if (item.left <= 0) remove(item, 'timeout');
    }
  };
  const wind = () => {
    const needed = shown.some((item) => item.left !== Infinity);
    if (needed && !clock) {
      last = performance.now();
      clock = window.setInterval(tick, TICK);
    } else if (!needed && clock) {
      clearInterval(clock);
      clock = 0;
    }
  };

  const top = (item: Item) => item.el.getBoundingClientRect().top;
  const rearrange = (run: () => void) => {
    const before = new Map(shown.map((item) => [item, top(item)]));
    run();
    for (const item of shown) {
      const was = before.get(item);
      if (was === undefined) continue;
      const y = was - (top(item) - item.y);
      if (Math.abs(y) > 0.5 || item.y) item.move.to([0], [y]);
    }
  };

  const fill = (item: Item) => {
    const { el, message } = item;
    const { kind, title, text, actions = [] } = message;
    const id = nextId('notification');
    const had = el.contains(doc.activeElement);
    const content = make('div', 'content');
    const heading = make('p', 'title');
    heading.id = `${id}-title`;
    if (kind) heading.append(make('span', 'word', `${word(kind)}: `));
    heading.append(title);
    content.append(heading);
    if (text) {
      const body = make('p', 'text', text);
      body.id = `${id}-text`;
      content.append(body);
      el.setAttribute('aria-describedby', body.id);
    } else el.removeAttribute('aria-describedby');
    if (actions.length) {
      const row = make('div', 'actions');
      for (const action of actions) {
        const button = make('button', undefined, action.text);
        button.setAttribute('type', 'button');
        button.setAttribute('data-tk', 'button');
        button.setAttribute('data-look', 'line');
        button.setAttribute('data-scale', 's');
        button.addEventListener('click', (e) => {
          action.onClick?.(e);
          if (!e.defaultPrevented) remove(item, 'action');
        });
        row.append(button);
      }
      content.append(row);
    }
    const close = make('button', 'close');
    close.setAttribute('type', 'button');
    close.setAttribute('data-tk', 'button');
    close.setAttribute('data-look', 'plain');
    close.setAttribute('data-scale', 's');
    close.setAttribute('data-icon', '');
    close.setAttribute('aria-label', all.closeLabel ?? 'Close');
    close.append(icon('close'));
    close.addEventListener('click', () => remove(item, 'close'));
    el.setAttribute('data-tone', message.tone ?? all.tone ?? 'c');
    if (kind) el.setAttribute('data-kind', kind);
    else el.removeAttribute('data-kind');
    el.setAttribute('aria-labelledby', heading.id);
    const parts: Node[] = [content, close];
    if (kind) {
      const sign = icon(kind);
      sign.setAttribute('data-part', 'icon');
      parts.unshift(sign);
    }
    el.replaceChildren(...parts);
    item.left = time(message);
    if (had) el.focus({ preventScroll: true });
  };

  const advance = () => {
    if (signal.aborted) return;
    settle();
    while (queue.length) {
      const item = queue[0]!;
      const room = shown.length < (all.max ?? 3) && region.offsetHeight < innerHeight * 0.6;
      if (shown.length && !room && !item.message.urgent) break;
      queue.shift();
      rearrange(() => {
        if (edge < 0) region.prepend(item.el);
        else region.append(item.el);
        shown[edge < 0 ? 'unshift' : 'push'](item);
      });
      item.move.to([0], [edge * (item.el.offsetHeight + 24)]);
      if (!calm()) item.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
      say(item.message);
    }
    wind();
  };

  const remove = (item: Item, reason: NotificationCloseReason) => {
    const waiting = queue.indexOf(item);
    if (waiting >= 0) {
      queue.splice(waiting, 1);
      item.message.onClose?.(reason);
      return;
    }
    const at = shown.indexOf(item);
    if (at < 0) return;
    const { el } = item;
    const active = el.contains(doc.activeElement) ? doc.activeElement! : null;
    const keyboard = active?.matches(':focus-visible') ?? false;
    const box = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth };
    const bottom = region.offsetHeight - box.top;
    item.move.stop();
    rearrange(() => {
      shown.splice(at, 1);
      if (calm()) return el.remove();
      Object.assign(el.style, {
        position: 'absolute',
        left: `${box.left}px`,
        width: `${box.width}px`,
        top: edge < 0 ? `${box.top}px` : 'auto',
        bottom: edge < 0 ? 'auto' : `${bottom - el.offsetHeight}px`,
      });
      el.inert = true;
      el.setAttribute('data-closing', '');
      void el
        .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' })
        .finished.catch(() => undefined)
        .then(() => el.remove());
    });
    if (active) {
      const neighbor = keyboard ? (shown[at] ?? shown[at - 1]) : undefined;
      const target = neighbor?.el ?? (back?.isConnected ? back : null);
      if (target) target.focus({ preventScroll: true });
      else (active as HTMLElement).blur();
    }
    item.message.onClose?.(reason);
    advance();
  };

  region.addEventListener(
    'focusin',
    (e) => {
      const from = e.relatedTarget as HTMLElement | null;
      if (from && !region.contains(from)) back = from;
    },
    { signal },
  );
  region.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const item = shown.find(({ el }) => el.contains(e.target as Node));
      if (!item) return;
      e.preventDefault();
      e.stopPropagation();
      remove(item, 'close');
    },
    { signal },
  );

  const api: Notifications = {
    element: region,
    set(next) {
      if (signal.aborted) return api;
      if (next.root !== undefined && findRoot(next.root) !== root)
        throw fault('notifications', region, 'the root is fixed; call notifications() with the new root instead');
      if (next.place !== undefined && next.place !== place)
        throw fault(
          'notifications',
          region,
          `the place is fixed at "${place}"; call notifications() with the new place instead`,
        );
      all = { ...all, ...next };
      if ('label' in next) caption();
      if ('max' in next) advance();
      return api;
    },
    show(message) {
      const el = make('div');
      el.setAttribute('data-tk', 'notification');
      el.setAttribute('role', 'group');
      el.tabIndex = -1;
      const item: Item = {
        message: { ...message },
        el,
        left: Infinity,
        y: 0,
        move: glide(region, [0], ([y]) => {
          item.y = y!;
          el.style.translate = y ? `0 ${y}px` : '';
        }),
      };
      if (!signal.aborted) {
        fill(item);
        if (message.urgent) queue.unshift(item);
        else queue.push(item);
        advance();
      }
      return {
        close: () => remove(item, 'close'),
        update(change) {
          const old = item.message;
          item.message = { ...old, ...change };
          if (!shown.includes(item)) {
            if (queue.includes(item)) fill(item);
            return;
          }
          rearrange(() => fill(item));
          if (old.title !== item.message.title || old.text !== item.message.text || old.kind !== item.message.kind)
            say(item.message);
          wind();
        },
      };
    },
    focus() {
      const item = edge < 0 ? shown[0] : shown.at(-1);
      item?.el.focus({ preventScroll: true });
    },
    clear() {
      for (const item of queue.splice(0)) item.message.onClose?.('clear');
      for (const item of [...shown]) remove(item, 'clear');
    },
    destroy() {
      if (signal.aborted) return;
      off.abort();
      restore();
    },
  };

  undo(() => {
    const open = [...shown.splice(0), ...queue.splice(0)];
    for (const { move } of open) move.stop();
    for (const { message } of open) message.onClose?.('destroy');
  });
  undo(() => {
    modals.disconnect();
    lost.disconnect();
    clearInterval(clock);
    region.remove();
    regions.get(root)?.delete(place);
  });
  settle();
  modals.observe(doc, { attributes: true, attributeFilter: ['open'], subtree: true });
  if (!regions.has(root)) regions.set(root, new Map());
  regions.get(root)!.set(place, api);
  return api;
}

import { GAP, isAway, readSide, spot } from './anchor';
import type { Align, Edges } from './anchor';
import type { Life, Widget } from '../shared/widget';

export interface FloatPoint {
  readonly clientX: number;
  readonly clientY: number;
  readonly buttons?: number | undefined;
}

export interface FloatOptions {
  trigger?: HTMLButtonElement | undefined;
}

export interface Float<O extends FloatOptions> extends Widget<HTMLElement, O> {
  readonly trigger: HTMLButtonElement | null;
  readonly isOpen: boolean;
  open(from?: Element | FloatPoint | null): void;
  close(): void;
}

const isPoint = (from: Element | FloatPoint | null): from is FloatPoint => from !== null && 'clientX' in from;

export function float<O extends FloatOptions>(
  life: Life<HTMLElement, O>,
  align: Align,
  opened: () => void = () => {},
): Omit<Float<O>, keyof Widget<HTMLElement, O>> {
  const { el, signal, attr, on } = life;
  const doc = el.ownerDocument;
  const scope = el.getRootNode() as Document | ShadowRoot;
  const id = el.id || life.id;
  const trigger =
    life.options.trigger ??
    [...scope.querySelectorAll<HTMLButtonElement>('[popovertarget]:not([popovertargetaction="hide"])')].find(
      (node) => node.getAttribute('popovertarget') === id,
    ) ??
    null;
  if (trigger && trigger.localName !== 'button') life.fail('the trigger must be a <button>');

  attr(el, 'id', id);
  attr(el, 'style', el.getAttribute('style'));
  attr(el, 'data-live', '');
  if (!el.hasAttribute('popover')) attr(el, 'popover', 'auto');
  if (trigger) {
    attr(trigger, 'popovertarget', id);
    attr(trigger, 'aria-expanded', 'false');
  }

  let isOpen = false;
  let ready = false;
  let due = false;
  let frame = 0;
  let next: Element | FloatPoint | null = null;
  let anchor: Element | null = null;
  let point: Edges | null = null;
  let back: Element | null = null;
  let last = '';
  let session: AbortController | null = null;
  let delay: AbortController | null = null;

  const place = () => {
    const at = point ?? anchor!.getBoundingClientRect();
    const panel = el.querySelector<HTMLElement>(':scope>[data-part="panel"]');
    const hidden = panel ? panel.scrollHeight - panel.clientHeight : 0;
    const rtl = getComputedStyle(anchor ?? el).direction === 'rtl';
    const wish = {
      side: readSide(el, rtl, 'bottom'),
      align: (el.dataset['align'] as Align | undefined) ?? align,
      gap: point ? 0 : GAP,
      rtl,
    };
    const { left, top, room } = spot(
      at,
      el.offsetWidth,
      el.offsetHeight + hidden,
      wish,
      doc.documentElement.clientWidth,
      innerHeight,
    );
    const now = `${left} ${top} ${room}`;
    if (now === last) return;
    last = now;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.style.setProperty('--_room', `${room}px`);
  };
  const follow = () => {
    if (!isOpen) return;
    if (!el.isConnected || !el.matches(':popover-open')) return ended();
    if (anchor && isAway(anchor)) return own.close();
    place();
    frame = requestAnimationFrame(follow);
  };
  const start = () => {
    if (!isOpen || ready) return;
    ready = true;
    cancelAnimationFrame(frame);
    follow();
    if (isOpen) opened();
  };
  const ended = () => {
    if (!isOpen) return;
    isOpen = false;
    cancelAnimationFrame(frame);
    session?.abort();
    if (trigger) attr(trigger, 'aria-expanded', 'false');
  };
  const giveBack = () => {
    if (!due || isOpen) return;
    due = false;
    const { activeElement, body } = doc;
    if (activeElement !== null && activeElement !== body && !el.contains(activeElement)) return;
    (activeElement as HTMLElement | null)?.blur();
    (back as HTMLElement | null)?.focus?.({ preventScroll: true });
  };

  const own: Omit<Float<O>, keyof Widget<HTMLElement, O>> = {
    trigger,
    get isOpen() {
      return isOpen;
    },
    open(from = null) {
      if (signal.aborted) return;
      delay?.abort();
      if (isPoint(from) && from.buttons) {
        const { clientX, clientY } = from;
        const wait = (delay = new AbortController());
        const once = { capture: true, signal: wait.signal };
        doc.addEventListener(
          'pointerup',
          () => setTimeout(() => !wait.signal.aborted && own.open({ clientX, clientY })),
          once,
        );
        doc.addEventListener('pointercancel', () => wait.abort(), once);
        return;
      }
      if (!from && !trigger) life.fail('open() needs an element or a point, because there is no trigger');
      if (isOpen) {
        if (!from) return;
        own.close();
      }
      if (!el.isConnected) return;
      next = from;
      el.showPopover();
      next = null;
      start();
    },
    close() {
      delay?.abort();
      if (!isOpen) return;
      if (el.matches(':popover-open')) el.hidePopover();
      ended();
      giveBack();
    },
  };

  on(el, 'beforetoggle', (event) => {
    if (event.target !== el) return;
    if ((event as ToggleEvent).newState === 'closed') return ended();
    const from = next ?? trigger;
    if (!from) return;
    point = isPoint(from) ? { left: from.clientX, right: from.clientX, top: from.clientY, bottom: from.clientY } : null;
    anchor = isPoint(from) ? null : from;
    back = anchor ?? doc.activeElement;
    isOpen = true;
    due = true;
    ready = false;
    last = '';
    if (trigger) attr(trigger, 'aria-expanded', 'true');
    session = new AbortController();
    if (point) {
      const once = { capture: true, signal: session.signal };
      doc.addEventListener('scroll', (e) => !el.contains(e.target as Node) && own.close(), once);
      window.addEventListener('resize', () => own.close(), once);
    }
    frame = requestAnimationFrame(start);
  });
  on(el, 'toggle', (event) => {
    if (event.target !== el) return;
    if (isOpen) start();
    else giveBack();
  });
  const escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.defaultPrevented || !isOpen) return;
    e.preventDefault();
    own.close();
  };
  on(el, 'keydown', escape);
  if (trigger) {
    on(trigger, 'keydown', escape);
    on(trigger, 'click', (e) => {
      if (e.defaultPrevented) return;
      e.preventDefault();
      if (isOpen) own.close();
      else own.open();
    });
  }
  life.undo(() => own.close());
  return own;
}

export function keepTrigger<O extends FloatOptions>(life: Life<HTMLElement, O>, trigger: HTMLButtonElement | null) {
  const next = life.options.trigger;
  if (next && next !== trigger) life.fail('the trigger is fixed; destroy it and make a new one');
}

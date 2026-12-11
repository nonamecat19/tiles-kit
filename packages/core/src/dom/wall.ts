import {
  adopt,
  createModel,
  load,
  reorder,
  resize,
  save,
  select,
  setEditing,
  syncOrder,
  toggleFocus,
  pressKey,
} from '../engine/model';
import type { Model, Saved } from '../engine/model';
import { createMotion, dragTo, drop, frames, mark, pickUp, retarget, step, tiltTo } from '../engine/motion';
import type { Frame } from '../engine/motion';
import { plan } from '../engine/plan';
import type { Plan } from '../engine/plan';
import type { Settings } from '../engine/settings';
import { parseAreas, parseBreaks } from '../parse';
import { LABELS } from './labels';
import type { Labels } from './labels';
import { createLedger } from './ledger';
import { calm, loop } from './loop';
import { SETTING_NAMES, readSettings, readTile, shiftPath } from './read';

export type WallOptions = { [K in keyof Settings]?: Settings[K] | undefined } & {
  cols?: number | undefined;
  breaks?: Readonly<Record<number, number>> | undefined;
  areas?: Readonly<Record<number, readonly string[]>> | undefined;
  labels?: Partial<Labels> | undefined;
};

export interface WallItem {
  x: number;
  y: number;
  w: number;
  h: number;
  host: string | null;
}

export interface WallInfo {
  cols: number;
  rows: number;
  cell: number;
  cellHeight: number;
  gap: number;
  r: number;
  joint: number;
  concave: number;
  width: number;
  height: number;
  order: string[];
  missing: string[];
  items: Record<string, WallItem>;
}

export interface WallEvents {
  'tk-layout': CustomEvent<WallInfo>;
  'tk-break': CustomEvent<{ from: number; to: number }>;
  'tk-rest': CustomEvent<null>;
  'tk-order': CustomEvent<{ order: string[] }>;
  'tk-error': CustomEvent<{ error: Error }>;
}

export interface Wall {
  readonly element: HTMLElement;
  readonly editing: boolean;
  readonly focused: string | null;
  set(options: WallOptions): Wall;
  edit(on?: boolean): Wall;
  focus(id: string | null): Wall;
  save(): Saved;
  load(saved: Partial<Saved> | null | undefined): Wall;
  info(): WallInfo | null;
  refresh(): Wall;
  destroy(): void;
}

type Reason = 'init' | 'resize' | 'markup' | 'set' | 'edit' | 'focus' | 'load';

const TILE_ATTRIBUTES = ['data-tile', 'data-size', 'data-size-plain', 'data-cut', 'data-slot', 'data-area', 'data-mat'];
const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const WALL_ATTRIBUTES = [...SETTING_NAMES.map((n) => `data-${kebab(n)}`), 'data-breaks', 'data-areas'];
const HOST_ATTRIBUTES = ['data-theme', 'data-mode'];
const HIDDEN =
  'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';

const walls = new WeakMap<HTMLElement, Wall>();
let count = 0;

export function wall(el: HTMLElement, options: WallOptions = {}): Wall {
  const known = walls.get(el);
  if (known) return known.set(options);

  const uid = `tk-hint-${++count}`;
  const own: WallOptions = { ...options };
  const doc = el.ownerDocument;
  const base = createLedger();
  const edited = createLedger();
  const off = new AbortController();
  const state = createMotion();
  let tiles = new Map<string, HTMLElement>();
  let windows = new Set<string>();
  let model: Model = createModel();
  let settings: Settings | null = null;
  let now: Plan | null = null;
  let painted = new Map<string, Frame>();
  let width = 0;
  let cols = 0;
  let left: number | null = null;
  let hadWindows = false;
  let grip: HTMLElement | null = null;
  let ownGrip = false;
  let live: HTMLElement | null = null;
  let hint: HTMLElement | null = null;
  let pointer: { x: number; y: number } | null = null;
  let pointerFrame = 0;
  let returnTo: HTMLElement | null = null;
  let follow: HTMLElement | null = null;
  let domOrder: string[] = [];
  let firstOrder: string[] = [];
  let host: HTMLElement | null = null;
  let held = -1;
  let watching = false;
  let dead = false;

  const labels = (): Labels => ({ ...LABELS, ...own.labels });
  const ids = () => [...tiles.keys()];
  const nameOf = (id: string) => {
    const tile = tiles.get(id);
    return tile?.dataset['label'] || tile?.getAttribute('aria-label') || id;
  };
  const emit = <K extends keyof WallEvents>(name: K, detail: WallEvents[K]['detail'], cancelable = false) =>
    el.dispatchEvent(new CustomEvent(name, { detail, cancelable }));
  const fail = (error: unknown) => {
    const e = error instanceof Error ? error : new Error(String(error));
    if (emit('tk-error', { error: e }, true))
      console.warn(e.message.startsWith('tiles-kit') ? e.message : `tiles-kit: ${e.message}`);
  };
  const say = (text: string) => {
    if (live) live.textContent = text;
  };
  const tileOf = (target: EventTarget | null): HTMLElement | null => {
    let node = target instanceof Element ? target.closest<HTMLElement>('[data-tile]') : null;
    while (node && node.parentElement !== el) node = node.parentElement?.closest<HTMLElement>('[data-tile]') ?? null;
    return node;
  };

  const collect = () => {
    const next = new Map<string, HTMLElement>();
    for (const tile of el.querySelectorAll<HTMLElement>(':scope > [data-tile]')) {
      const id = tile.dataset['tile']!;
      if (next.has(id)) fail(new Error(`Two tiles share the id "${id}"`));
      else next.set(id, tile);
    }
    for (const [id, tile] of tiles) {
      if (next.get(id) === tile) continue;
      edited.restore(tile);
      base.restore(tile);
      painted.delete(id);
    }
    const before = domOrder;
    domOrder = [...next.keys()];
    model = adopt(model, before, domOrder);
    for (const [id, tile] of next) {
      if (tiles.get(id) === tile) continue;
      const old = state.tiles.find((t) => t.id === id);
      if (old) old.dirty = true;
      if ([...el.children].indexOf(tile) % 3 === 0) base.attr(tile, 'data-alt', '');
    }
    tiles = next;
    firstOrder = [...firstOrder, ...domOrder.filter((id) => !firstOrder.includes(id))];
  };

  const measure = (): number => {
    const parent = el.parentElement;
    if (settings?.layout !== 'rail' || !parent) return el.clientWidth;
    const css = getComputedStyle(parent);
    return parent.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  };

  const paint = (all = false) => {
    if (!settings) return;
    const set = frames(state, settings);
    const changed = new Set(set.changed);
    for (const f of set.frames) {
      const tile = tiles.get(f.id);
      if (!tile || (!all && !changed.has(f.id) && painted.get(f.id) === f)) continue;
      painted.set(f.id, f);
      const turn =
        f.rx || f.ry ? ` perspective(900px) rotateX(${f.rx.toFixed(3)}deg) rotateY(${f.ry.toFixed(3)}deg)` : '';
      const scale = Math.abs(f.scale - 1) > 0.0005 ? ` scale(${f.scale.toFixed(4)})` : '';
      base.style(tile, 'transform', `translate3d(${f.x.toFixed(2)}px,${f.y.toFixed(2)}px,0)${turn}${scale}`);
      base.style(tile, 'width', `${f.w.toFixed(2)}px`);
      base.style(tile, 'height', `${f.h.toFixed(2)}px`);
      base.style(tile, 'z-index', f.z ? String(f.z) : '');
      base.style(tile, '--tk-path', `path("${f.path}")`);
      base.style(tile, '--tk-ring-path', f.ring ? `path(evenodd,"${f.ring}")` : 'path("M0 0Z")');
    }
    if (windows.size || hadWindows) {
      const shapes = set.frames.filter((f) => windows.has(f.id)).map((f) => shiftPath(f.path, f.x, f.y));
      base.style(el, '--tk-windows', `path("${shapes.join('') || 'M0 0Z'}")`);
      hadWindows = windows.size > 0;
    }
    if (grip) {
      const f =
        model.editing && model.selected !== null && model.focused === null ? painted.get(model.selected) : undefined;
      base.style(grip, 'display', f ? '' : 'none');
      if (f) base.style(grip, 'transform', `translate3d(${f.x + f.w - 18}px,${f.y + f.h - 18}px,0)`);
    }
  };

  const motion = loop((dt) => {
    if (!settings) return false;
    step(state, dt, settings);
    if (!fit()) paint();
    if (dead) return false;
    if (state.moving) return true;
    follow?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    follow = null;
    emit('tk-rest', null);
    return false;
  });

  const describe = (p: Plan): WallInfo => ({
    cols: p.cols,
    rows: p.rows,
    cell: p.cw,
    cellHeight: p.ch,
    gap: p.gap,
    r: p.R,
    joint: p.J,
    concave: p.concave,
    width: p.width,
    height: p.height,
    order: [...p.order],
    missing: [...p.missing],
    items: Object.fromEntries(
      p.targets.map((t) => [t.id, { x: t.cell[0], y: t.cell[1], w: t.span[0], h: t.span[1], host: t.host }]),
    ),
  });

  const dressTiles = (p: Plan) => {
    const targets = new Map(p.targets.map((t) => [t.id, t]));
    for (const [id, tile] of tiles) {
      const t = targets.get(id);
      base.style(tile, 'visibility', t ? '' : 'hidden');
      if (!t) continue;
      base.style(tile, '--tk-w', String(t.span[0]));
      base.style(tile, '--tk-h', String(t.span[1]));
      base.attr(tile, 'data-full', t.full ? '' : null);
      base.attr(tile, 'data-away', t.away ? '' : null);
    }
  };

  const findWindows = () => {
    windows = new Set();
    for (const [id, tile] of tiles) {
      if (getComputedStyle(tile).getPropertyValue('--tk-window').trim() === '1') windows.add(id);
    }
  };

  const dressEditing = () => {
    if (!model.editing) return;
    const text = labels();
    for (const [id, tile] of tiles) {
      edited.attr(tile, 'tabindex', '0');
      if (!tile.hasAttribute('role')) edited.attr(tile, 'role', 'group');
      edited.attr(tile, 'aria-roledescription', text.tile);
      if (!tile.hasAttribute('aria-labelledby')) edited.attr(tile, 'aria-label', nameOf(id));
      edited.attr(tile, 'aria-describedby', uid);
      edited.attr(tile, 'data-sel', id === model.selected ? '' : null);
    }
    if (hint) hint.textContent = text.hint;
  };

  const update = (why: Reason): boolean => {
    if (dead) return false;
    watch();
    const css = getComputedStyle(el);
    const next = readSettings(el, css, own as Partial<Settings>);
    if (settings?.layout === 'rail' && next.layout !== 'rail') base.style(el, 'min-width', '');
    settings = next;
    const size = measure();
    if (size <= 0) return false;
    width = size;
    collect();
    const areas = own.areas ?? (el.dataset['areas'] ? parseAreas(el.dataset['areas']) : undefined);
    const breaks = own.breaks ?? (el.dataset['breaks'] ? parseBreaks(el.dataset['breaks']) : undefined);
    let p: Plan;
    try {
      p = plan({
        specs: [...tiles.values()].map(readTile),
        width: size,
        settings: next,
        model,
        cols: own.cols,
        breaks,
        areas,
      });
    } catch (error) {
      fail(error);
      return false;
    }
    const first = now === null;
    const before = cols;
    now = p;
    cols = p.cols;
    const steady = why === 'resize' && before === cols;
    const jump = first || why === 'init' || calm() || (steady && !state.moving);
    const at = steady ? el.offsetLeft : null;
    if (steady) findWindows();
    if (!el.hasAttribute('data-ready')) base.attr(el, 'data-ready', '');
    base.style(el, 'height', `${p.height}px`);
    if (next.layout === 'rail') base.style(el, 'min-width', `${p.width}px`);
    base.style(el, '--tk-R', `${p.R.toFixed(2)}px`);
    base.style(el, '--tk-G', `${p.gap}px`);
    base.attr(el, 'data-cols', String(cols));
    const seen = at ?? el.offsetLeft;
    const shift = left === null || jump || steady ? 0 : left - seen;
    left = seen;
    retarget(state, p, next, jump, shift, steady);
    dressTiles(p);
    if (!steady) findWindows();
    dressEditing();
    paint(true);
    if (state.moving) motion.run();
    emit('tk-layout', describe(p));
    if (before && before !== cols) emit('tk-break', { from: before, to: cols });
    return true;
  };

  const fit = (): boolean => {
    const size = measure();
    return size > 0 && size !== width && update(width ? 'resize' : 'init');
  };

  const relevant = (records: MutationRecord[]) =>
    records.some((r) => {
      if (r.type === 'childList')
        return (
          r.target === el &&
          [...r.addedNodes, ...r.removedNodes].some((n) => n instanceof HTMLElement && n.hasAttribute('data-tile'))
        );
      if (r.target === host && HOST_ATTRIBUTES.includes(r.attributeName!)) return true;
      if (r.target === el) return WALL_ATTRIBUTES.includes(r.attributeName!);
      return r.target.parentNode === el && TILE_ATTRIBUTES.includes(r.attributeName!);
    });
  const observer = new MutationObserver((records) => {
    if (relevant(records)) update('markup');
  });

  const watch = () => {
    const found = el.closest<HTMLElement>('[data-theme]');
    if (watching && found === host) return;
    watching = true;
    host = found;
    observer.disconnect();
    const own = [...TILE_ATTRIBUTES, ...WALL_ATTRIBUTES, ...(host === el ? HOST_ATTRIBUTES : [])];
    observer.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: own });
    if (host && host !== el) observer.observe(host, { attributes: true, attributeFilter: HOST_ATTRIBUTES });
  };

  const arrange = () => {
    const order = syncOrder(model, ids());
    if (order.every((id, i) => id === domOrder[i])) return;
    if (!emit('tk-order', { order }, true)) return;
    const pending = relevant(observer.takeRecords());
    const active = doc.activeElement;
    const parent = el as HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void };
    const nodes = order.map((id) => tiles.get(id)!);
    const slots = [...el.children].filter((c) => nodes.includes(c as HTMLElement));
    const marker = doc.createComment('');
    slots.at(-1)!.after(marker);
    for (const node of nodes) {
      if (parent.moveBefore) parent.moveBefore(node, marker);
      else parent.insertBefore(node, marker);
    }
    marker.remove();
    domOrder = order;
    if (active instanceof HTMLElement && el.contains(active) && doc.activeElement !== active)
      active.focus({ preventScroll: true });
    observer.takeRecords();
    if (pending) update('markup');
  };

  const announceMove = (id: string) => {
    const order = syncOrder(model, ids());
    say(labels().moved(nameOf(id), order.indexOf(id) + 1, order.length));
  };

  const local = (e: PointerEvent): [number, number] => {
    const box = el.getBoundingClientRect();
    const scale = box.width / el.offsetWidth || 1;
    return [(e.clientX - box.left) / scale - el.clientLeft, (e.clientY - box.top) / scale - el.clientTop];
  };

  const lean = (target: EventTarget | null, x: number, y: number) => {
    if (!settings?.tilt || calm()) return;
    const tile = tileOf(target);
    tiltTo(state, tile?.dataset['tile'] ?? null, x, y, settings.tilt);
    if (state.moving) motion.run();
  };

  const light = () => {
    pointerFrame ||= requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!pointer) return;
      for (const [id, f] of painted) {
        const tile = tiles.get(id);
        if (!tile) continue;
        base.style(tile, '--tk-px', `${(pointer.x - f.x).toFixed(0)}px`);
        base.style(tile, '--tk-py', `${(pointer.y - f.y).toFixed(0)}px`);
      }
    });
  };

  const release = () => {
    if (!state.drag || !settings) return;
    const { live: moved, size, id } = state.drag;
    drop(state, settings);
    base.attr(el, 'data-drag', null);
    arrange();
    if (moved) {
      const span = now?.targets.find((t) => t.id === id)?.span;
      if (size && span) say(labels().resized(nameOf(id), span[0], span[1]));
      else announceMove(id);
    }
    motion.run();
  };

  const listen = <K extends keyof HTMLElementEventMap>(
    name: K,
    run: (e: HTMLElementEventMap[K]) => void,
    capture = false,
  ) => el.addEventListener(name, run, { signal: off.signal, capture });

  listen('pointerdown', (e) => {
    if (!model.editing || model.focused !== null || e.button > 0 || !settings) return;
    const target = e.target as Element;
    if (state.drag || target.closest('[data-free]')) return;
    const onGrip = grip !== null && target.closest('[data-grip]') === grip;
    const id = onGrip ? model.selected : tileOf(target)?.dataset['tile'];
    if (!id) return;
    const [x, y] = local(e);
    const picked = pickUp(state, id, x, y, onGrip);
    if (!picked) return;
    e.preventDefault();
    held = e.pointerId;
    model = select(model, picked);
    base.attr(el, 'data-drag', onGrip ? 'size' : 'move');
    dressEditing();
    tiles.get(picked)?.focus({ preventScroll: true });
    paint();
  });
  listen('pointermove', (e) => {
    const [x, y] = local(e);
    pointer = { x, y };
    light();
    if (!state.drag) lean(e.target, x, y);
  });
  const settle = () => lean(null, 0, 0);
  listen('pointerup', (e) => {
    if (e.pointerType === 'touch') settle();
  });
  listen('pointercancel', settle);
  listen('pointerleave', () => {
    if (!state.drag) settle();
  });
  const outside = <K extends 'pointermove' | 'pointerup' | 'pointercancel'>(name: K, run: (e: PointerEvent) => void) =>
    doc.addEventListener(
      name,
      (e) => {
        if (state.drag && e.pointerId === held) run(e);
      },
      { signal: off.signal },
    );
  outside('pointermove', (e) => {
    const drag = state.drag;
    if (!drag || !now) return;
    const [x, y] = local(e);
    const was = drag.live;
    const action = dragTo(state, x, y, performance.now());
    if (!drag.live) return;
    if (!was) el.setPointerCapture(e.pointerId);
    if (action) {
      model =
        action.type === 'resize'
          ? resize(model, action.id, action.w, action.h, now.cols)
          : reorder(model, ids(), action.id, action.to);
      update('edit');
    }
    motion.run();
  });
  outside('pointerup', release);
  outside('pointercancel', release);
  listen(
    'click',
    (e) => {
      if (!model.editing || (e.target as Element).closest('[data-free]')) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  listen('keydown', (e) => {
    const tile = e.target as HTMLElement;
    if (!model.editing || !now || state.drag || tile.parentElement !== el || !e.key.startsWith('Arrow')) return;
    const id = tile.dataset['tile'];
    if (!id || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const next = pressKey(model, now, id, e.key, e.shiftKey);
    if (next === model) return;
    const resized = next.sizes !== model.sizes;
    model = next;
    update('edit');
    arrange();
    follow = tile;
    const picked = model.selected ?? id;
    const span = now.targets.find((t) => t.id === picked)?.span;
    if (resized && span) say(labels().resized(nameOf(picked), span[0], span[1]));
    else announceMove(picked);
    if (!state.moving) motion.run();
  });
  listen('focusin', (e) => {
    const target = e.target as HTMLElement;
    const tile = tileOf(target);
    if (!tile) return;
    const id = tile.dataset['tile']!;
    const whole = target === tile || (target.parentElement === tile && target.hasAttribute('data-in'));
    if (whole && target.matches(':focus-visible')) {
      mark(state, id);
      base.attr(tile, 'data-mark', '');
      paint();
    }
    if (model.editing && target === tile && !state.drag && model.selected !== id) {
      model = select(model, id);
      dressEditing();
      paint();
    }
  });
  listen('focusout', () => {
    if (state.marked === null) return;
    const tile = tiles.get(state.marked);
    mark(state, null);
    if (tile) base.attr(tile, 'data-mark', null);
    paint();
  });
  doc.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || model.focused === null) return;
      if (e.target === doc.body || el.contains(e.target as Node)) api.focus(null);
    },
    { signal: off.signal },
  );

  const showTools = () => {
    grip = el.querySelector<HTMLElement>(':scope > [data-grip]');
    if (!grip) {
      ownGrip = true;
      grip = doc.createElement('span');
      grip.setAttribute('data-grip', '');
      grip.setAttribute('aria-hidden', 'true');
      el.append(grip);
    }
    live = doc.createElement('div');
    live.setAttribute('aria-live', 'polite');
    live.style.cssText = HIDDEN;
    hint = doc.createElement('div');
    hint.id = uid;
    hint.style.cssText = HIDDEN;
    el.after(hint, live);
  };
  const hideTools = () => {
    if (ownGrip) grip?.remove();
    else if (grip) base.restore(grip);
    ownGrip = false;
    grip = null;
    live?.remove();
    hint?.remove();
    live = hint = null;
  };

  const api: Wall = {
    element: el,
    get editing() {
      return model.editing;
    },
    get focused() {
      return model.focused;
    },
    set(next) {
      Object.assign(own, next);
      update('set');
      return api;
    },
    edit(on = !model.editing) {
      if (dead || on === model.editing) return api;
      if (!on) release();
      model = setEditing(model, ids(), on);
      if (on) showTools();
      else hideTools();
      base.attr(el, 'data-edit', on ? '' : null);
      if (on) dressEditing();
      else edited.restore();
      paint();
      return api;
    },
    focus(id) {
      if (dead || (id !== null && !tiles.has(id))) return api;
      release();
      const before = model.focused;
      model = toggleFocus(model, id);
      if (model.focused === before) return api;
      update('focus');
      const active = doc.activeElement;
      const opened = model.focused === null ? null : tiles.get(model.focused)!;
      if (opened && active instanceof HTMLElement && el.contains(active) && !opened.contains(active)) {
        returnTo = active;
        if (!opened.hasAttribute('tabindex')) base.attr(opened, 'tabindex', '-1');
        opened.focus({ preventScroll: true });
      } else if (!opened) {
        returnTo?.focus({ preventScroll: true });
        returnTo = null;
      }
      if (opened) say(labels().opened(nameOf(model.focused!)));
      else if (before !== null) say(labels().closed(nameOf(before)));
      return api;
    },
    save: () => save(model, ids()),
    load(saved) {
      if (dead) return api;
      model = load(model, saved?.order ? saved : { ...saved, order: firstOrder });
      update('load');
      arrange();
      return api;
    },
    info: () => (now ? describe(now) : null),
    refresh() {
      update('set');
      return api;
    },
    destroy() {
      if (dead) return;
      dead = true;
      off.abort();
      motion.stop();
      cancelAnimationFrame(pointerFrame);
      sizes.disconnect();
      observer.disconnect();
      hideTools();
      edited.restore();
      base.restore();
      painted = new Map();
      walls.delete(el);
    },
  };

  const sizes = new ResizeObserver(() => {
    fit();
  });

  walls.set(el, api);
  update('init');
  sizes.observe(el);
  if (el.parentElement) sizes.observe(el.parentElement);
  return api;
}

import { adopt, createModel, load, save, setEditing, toggleFocus } from '../engine/model';
import { createMotion, frames, movingTiles, retarget, step } from '../engine/motion';
import { createPlanner } from '../engine/plan';
import type { Plan } from '../engine/plan';
import type { Settings } from '../engine/settings';
import type { Wall, WallEvents, WallInfo, WallOptions } from './contract';
import { attachInput } from './input';
import type { WallState } from './input';
import { createLedger } from './ledger';
import { createPointerLight } from './light';
import { calm, loop } from './loop';
import { createMovingMarks } from './marks';
import { createObservers } from './observe';
import { createOpener } from './opener';
import { createPainter } from './painter';
import { createSurvey } from './read';
import { createRoster } from './roster';
import { createEditTools, nameOf } from './tools';

type Reason = 'init' | 'settle' | 'resize' | 'markup' | 'set' | 'edit' | 'focus' | 'load';

const walls = new WeakMap<HTMLElement, Wall>();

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

export function wall(el: HTMLElement, options: WallOptions = {}): Wall {
  const known = walls.get(el);
  if (known) return known.set(options);

  const own: WallOptions = { ...options };
  const off = new AbortController();
  const state: WallState = { motion: createMotion(), model: createModel(), settings: null, plan: null };
  const plan = createPlanner();
  const ledger = createLedger();
  let width = 0;
  let left: number | null = null;
  let follow: HTMLElement | null = null;
  let restDue = false;
  let dead = false;

  const emit = <K extends keyof WallEvents>(name: K, detail: WallEvents[K]['detail'], cancelable = false) =>
    el.dispatchEvent(new CustomEvent(name, { detail, cancelable }));
  const fail = (error: unknown) => {
    const e = error instanceof Error ? error : new Error(String(error));
    if (emit('tk-error', { error: e }, true))
      console.warn(e.message.startsWith('tiles-kit') ? e.message : `tiles-kit: ${e.message}`);
  };

  const survey = createSurvey(el, own);
  const painter = createPainter(el, ledger);
  const tools = createEditTools(el, ledger, () => own.labels);
  const opener = createOpener(el, ledger);
  const light = createPointerLight(el, ledger, () => roster.tiles, painter.painted);
  const marks = createMovingMarks(el, ledger, () => {
    paint();
    if (restDue && !state.motion.moving) rest();
  });
  const roster = createRoster(el, {
    added(tile, position) {
      if (position % 3 === 0) ledger.attr(tile, 'data-alt', '');
    },
    removed(id, tile) {
      tools.forget(tile);
      ledger.restore(tile);
      painter.forget(id);
      marks.forget(tile);
      light.forget(tile);
    },
    repeated: (id) => fail(new Error(`Two tiles share the id "${id}"`)),
  });

  const paint = (all = false) => {
    if (!state.settings) return;
    const { model } = state;
    painter.paint(frames(state.motion, state.settings).frames, roster.tiles, all);
    if (tools.grip) painter.placeGrip(tools.grip, model.editing && model.focused === null ? model.selected : null);
    marks.sync(roster.tiles, movingTiles(state.motion));
  };

  const rest = () => {
    restDue = marks.resizing;
    if (restDue) return;
    follow?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    follow = null;
    emit('tk-rest', null);
  };

  const motion = loop((dt) => {
    if (!state.settings) return false;
    step(state.motion, dt, state.settings);
    if (!fit('resize')) paint();
    if (dead) return false;
    if (state.motion.moving) return true;
    rest();
    return false;
  });

  const dress = () => {
    light.reset();
    if (state.model.editing) tools.dress(roster.tiles, state.model.selected);
  };

  const dressWall = (p: Plan, settings: Settings) => {
    ledger.attr(el, 'data-ready', '');
    ledger.style(el, 'height', `${p.height}px`);
    if (settings.layout === 'rail') ledger.style(el, 'min-width', `${p.width}px`);
    ledger.style(el, '--tk-R', `${p.R.toFixed(2)}px`);
    ledger.style(el, '--tk-G', `${p.gap}px`);
    ledger.attr(el, 'data-cols', String(p.cols));
  };

  const dressTiles = (p: Plan) => {
    const targets = new Map(p.targets.map((t) => [t.id, t]));
    for (const [id, tile] of roster.tiles) {
      const t = targets.get(id);
      ledger.style(tile, 'visibility', t ? '' : 'hidden');
      if (!t) continue;
      ledger.style(tile, '--tk-w', String(t.span[0]));
      ledger.style(tile, '--tk-h', String(t.span[1]));
      ledger.attr(tile, 'data-full', t.full ? '' : null);
      ledger.attr(tile, 'data-away', t.away ? '' : null);
    }
  };

  const update = (why: Reason): boolean => {
    if (dead) return false;
    observers.followTheme();
    const settings = survey.settings();
    if (state.settings?.layout === 'rail' && settings.layout !== 'rail') ledger.style(el, 'min-width', '');
    state.settings = settings;
    const size = survey.width(settings);
    if (size <= 0) return false;
    width = size;
    const orderBefore = roster.order;
    roster.collect();
    state.model = adopt(state.model, orderBefore, roster.order);
    const last = state.plan;
    let p: Plan;
    try {
      p = plan({ specs: survey.tiles(roster.tiles), width: size, settings, model: state.model, ...survey.limits() });
    } catch (error) {
      fail(error);
      return false;
    }
    state.plan = p;
    const resized = why === 'resize' || why === 'settle';
    const steady = resized && last?.cols === p.cols;
    const jump = !last || why === 'init' || calm() || (steady && !state.motion.moving);
    const place = steady ? el.offsetLeft : null;
    if (steady) painter.windows = survey.windows(roster.tiles);
    if (why === 'resize') marks.resized();
    dressWall(p, settings);
    const seen = place ?? el.offsetLeft;
    const shift = left === null || jump || steady ? 0 : left - seen;
    left = seen;
    retarget(state.motion, p, settings, jump, shift, steady);
    dressTiles(p);
    if (!steady) painter.windows = survey.windows(roster.tiles);
    dress();
    paint(true);
    if (state.motion.moving) motion.run();
    emit('tk-layout', describe(p));
    if (last && last.cols !== p.cols) emit('tk-break', { from: last.cols, to: p.cols });
    return true;
  };

  const fit = (why: 'resize' | 'settle'): boolean => {
    const size = survey.width(state.settings);
    return size > 0 && size !== width && update(width ? why : 'init');
  };

  const arrange = () => {
    const order = roster.wanted(state.model);
    if (!order || !emit('tk-order', { order }, true)) return;
    const pending = observers.takeChanges();
    roster.reorder(order);
    observers.takeChanges();
    if (pending) update('markup');
  };

  const observers = createObservers(el, {
    markup: () => update('markup'),
    size: (first) => fit(first ? 'settle' : 'resize'),
  });

  const input = attachInput(
    el,
    { state, roster, tools, light, ledger, signal: off.signal },
    {
      replan: () => update('edit'),
      arrange,
      dress,
      paint,
      run: motion.run,
      follow(tile) {
        follow = tile;
      },
      collapse: () => api.focus(null),
    },
  );

  const api: Wall = {
    element: el,
    get editing() {
      return state.model.editing;
    },
    get focused() {
      return state.model.focused;
    },
    set(next) {
      Object.assign(own, next);
      update('set');
      return api;
    },
    edit(on = !state.model.editing) {
      if (dead || on === state.model.editing) return api;
      if (!on) input.release();
      state.model = setEditing(state.model, roster.ids(), on);
      if (on) tools.show();
      else tools.hide();
      ledger.attr(el, 'data-edit', on ? '' : null);
      dress();
      paint();
      return api;
    },
    focus(id) {
      if (dead || (id !== null && !roster.tiles.has(id))) return api;
      input.release();
      const before = state.model.focused;
      state.model = toggleFocus(state.model, id);
      const now = state.model.focused;
      if (now === before) return api;
      update('focus');
      const told = now ?? before!;
      const name = nameOf(told, roster.tiles.get(told));
      if (now === null) opener.leave();
      else opener.enter(roster.tiles.get(now)!);
      tools.say((text) => (now === null ? text.closed(name) : text.opened(name)));
      return api;
    },
    save: () => save(state.model, roster.ids()),
    load(saved) {
      if (dead) return api;
      state.model = load(state.model, saved?.order ? saved : { ...saved, order: [...roster.firstOrder] });
      update('load');
      arrange();
      return api;
    },
    info: () => (state.plan ? describe(state.plan) : null),
    refresh() {
      update('set');
      return api;
    },
    destroy() {
      if (dead) return;
      dead = true;
      off.abort();
      motion.stop();
      light.stop();
      marks.stop();
      observers.stop();
      tools.hide();
      ledger.restore();
      walls.delete(el);
    },
  };

  walls.set(el, api);
  update('init');
  observers.observeSize();
  return api;
}

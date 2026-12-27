import { adopt, createModel, load, openTile, save, setEditing } from '../arrangement/index';
import type { SavedInput } from '../arrangement/index';
import { createLedger } from '../dom/ledger';
import { calm, loop } from '../dom/loop';
import { resolveTarget } from '../dom/target';
import { LayoutError } from '../layout/areas';
import { createMotion, frames, retarget, step } from '../motion/index';
import { movingTiles } from '../motion/travel';
import type { Plan, TileSpec } from '../plan/index';
import { createPlanner } from '../plan/plan';
import type { Settings } from '../settings';
import { WallError } from './contract';
import type { Wall, WallInfo, WallOptions } from './contract';
import { attachInput } from './editing/input';
import type { WallState } from './editing/input';
import { createEditTools, nameOf } from './editing/tools';
import { createPointerLight } from './light';
import { createObservers } from './observe';
import { createOpener } from './opener';
import { createMovingMarks } from './paint/marks';
import { createPainter } from './paint/painter';
import { createReporter } from './report';
import { createRoster } from './roster';
import { createSurvey } from './survey';

type Reason = 'init' | 'settle' | 'resize' | 'markup' | 'set' | 'edit' | 'open' | 'load';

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

function toWallError(error: unknown): WallError {
  if (error instanceof LayoutError) return new WallError('areas', error.message, error.tiles);
  const text = error instanceof Error ? error.message : String(error);
  return new WallError('invalid-value', `tiles-kit: ${text}`);
}

export function wall<Id extends string = string>(
  target: HTMLElement | string,
  options?: WallOptions<NoInfer<Id>>,
): Wall<Id> {
  const el = resolveTarget('wall', target);
  const known = walls.get(el);
  if (known && options) known.set(options);
  return (known ?? createWall(el, { ...options })) as unknown as Wall<Id>;
}

function createWall(el: HTMLElement, own: WallOptions): Wall {
  const off = new AbortController();
  const state: WallState = { motion: createMotion(), model: createModel(), settings: null, plan: null };
  const plan = createPlanner();
  const ledger = createLedger();
  let width = 0;
  let left: number | null = null;
  let follow: HTMLElement | null = null;
  let restDue = false;
  let dead = false;
  let isNew = true;
  let turn = 0;
  let isBatching = false;
  let isDue = false;
  let specs: readonly TileSpec[] = [];
  const waiting = new Set<() => void>();

  const { emit, settle, stop: stopReports } = createReporter(el);
  const survey = createSurvey(el, own);
  const painter = createPainter(el, ledger);
  const tools = createEditTools(el, ledger, () => own.labels);
  const opener = createOpener(el, ledger);
  const light = createPointerLight(el, ledger, () => roster.tiles, painter.painted);
  const marks = createMovingMarks(el, ledger, () => {
    paint();
    if (restDue && !state.motion.moving) rest();
    release();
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
  });

  const paint = (all = false) => {
    if (dead || !state.settings) return;
    const { model } = state;
    painter.paint(frames(state.motion, state.settings).frames, roster.tiles, all);
    if (tools.grip) painter.placeGrip(tools.grip, model.editing && model.opened === null ? model.selected : null);
    marks.sync(roster.tiles, movingTiles(state.motion));
  };

  const rest = () => {
    restDue = marks.resizing;
    if (restDue) return;
    follow?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    follow = null;
    emit('tk-rest', null);
    release();
  };

  const isStill = () => !state.motion.moving && !motion.active && !marks.active && !restDue;

  const release = () => {
    if (!dead && !isStill()) return;
    for (const done of waiting) done();
    waiting.clear();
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

  const collect = () => {
    const before = roster.order;
    roster.collect();
    state.model = adopt(state.model, before, roster.order);
  };

  const update = (why: Reason): boolean => {
    if (dead) return false;
    if (isBatching) {
      isDue = true;
      return false;
    }
    const resized = why === 'resize' || why === 'settle';
    const mine = ++turn;
    const wrong: WallError[] = [];
    const faults: WallError[] = [];
    observers.followTheme();
    const told = resized ? undefined : (message: string) => void wrong.push(new WallError('invalid-value', message));
    const settings = survey.settings(told);
    const limits = survey.limits(told);
    if (state.settings?.layout === 'rail' && settings.layout !== 'rail') ledger.style(el, 'min-width', '');
    state.settings = settings;
    const size = survey.width(settings);
    if (!resized) collect();
    width = Math.max(0, size);
    if (!width) return false;
    if (!resized) {
      for (const id of roster.repeated)
        faults.push(new WallError('duplicate-id', `tiles-kit: two tiles share the id "${id}"`, [id]));
      specs = survey.tiles(roster.tiles, ({ id, message }) =>
        faults.push(new WallError('invalid-value', message, [id])),
      );
    }
    const report = (failed: readonly WallError[]) => {
      if (mine !== turn) return;
      if (!resized) {
        settle('settings', wrong);
        settle('markup', faults);
      }
      settle('plan', failed);
    };

    const last = state.plan;
    let p: Plan;
    try {
      p = plan({ specs, width: size, settings, model: state.model, ...limits });
    } catch (error) {
      report([toWallError(error)]);
      return false;
    }
    state.plan = p;
    const steady = resized && last?.cols === p.cols;
    const jump = !last || why === 'init' || isNew || calm() || (steady && !state.motion.moving);
    const place = steady ? el.offsetLeft : null;
    if (steady) painter.windows = survey.windows(roster.tiles);
    if (why === 'resize') marks.resized();
    dressWall(p, settings);
    const seen = place ?? el.offsetLeft;
    const shift = left === null || jump || steady ? 0 : left - seen;
    left = seen;
    retarget(state.motion, p, settings, { jump, shift, ride: steady });
    if (!state.motion.drag) input.forget();
    dressTiles(p);
    if (!steady) painter.windows = survey.windows(roster.tiles);
    dress();
    paint(true);
    if (state.motion.moving) motion.run();
    emit('tk-layout', describe(p));
    if (last && last.cols !== p.cols) emit('tk-break', { from: last.cols, to: p.cols });
    if ((last?.opened ?? null) !== p.opened) emit('tk-open', { id: p.opened });
    report([]);
    return true;
  };

  const takeMarkup = () => {
    if (dead || !observers.takeChanges()) return;
    if (isBatching) collect();
    update('markup');
  };

  const fit = (why: 'resize' | 'settle'): boolean => {
    const size = survey.width(state.settings);
    return size > 0 && size !== width && update(width ? why : 'init');
  };

  const arrange = () => {
    const wanted = roster.wanted(state.model);
    if (!wanted || !emit('tk-order', { order: wanted }, true)) return;
    takeMarkup();
    const order = dead ? null : roster.wanted(state.model);
    if (!order) return;
    roster.reorder(order);
    observers.takeChanges();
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
      saved: () => emit('tk-save', save(state.model, roster.ids())),
      dress,
      paint,
      run() {
        if (!dead) motion.run();
      },
      follow(tile) {
        follow = tile;
      },
      collapse: () => api.open(null),
    },
  );

  const api: Wall = {
    element: el,
    get editing() {
      return state.model.editing;
    },
    get opened() {
      return state.model.opened;
    },
    set(next) {
      if (dead) return api;
      Object.assign(own, next);
      return api.refresh();
    },
    edit(on = !state.model.editing) {
      if (dead || on === state.model.editing) return api;
      if (!on) input.release();
      if (dead) return api;
      state.model = setEditing(state.model, roster.ids(), on);
      if (on) tools.show();
      else tools.hide();
      ledger.attr(el, 'data-edit', on ? '' : null);
      dress();
      paint();
      return api;
    },
    open(id) {
      takeMarkup();
      if (dead) return api;
      const isUnknown = id !== null && !roster.tiles.has(id);
      settle(
        'open',
        isUnknown ? [new WallError('unknown-tile', `tiles-kit: open("${id}"): the wall has no such tile`, [id])] : [],
      );
      if (isUnknown || dead || id === state.model.opened) return api;
      input.release();
      const before = state.model.opened;
      if (dead || id === before || (id !== null && !roster.tiles.has(id))) return api;
      state.model = openTile(state.model, id);
      update('open');
      if (dead || state.model.opened !== id) return api;
      const told = id ?? before!;
      const name = nameOf(told, roster.tiles.get(told));
      if (id === null) opener.leave();
      else opener.enter(roster.tiles.get(id)!);
      tools.say((text) => (id === null ? text.closed(name) : text.opened(name)));
      return api;
    },
    save() {
      takeMarkup();
      return save(state.model, roster.ids());
    },
    load(saved: SavedInput | null | undefined) {
      takeMarkup();
      if (dead) return api;
      const next = load(state.model, saved);
      state.model = next.order ? next : { ...next, order: [...roster.firstOrder] };
      update('load');
      if (!dead) arrange();
      return api;
    },
    info: () => (state.plan ? describe(state.plan) : null),
    settled: () =>
      new Promise((done) => {
        waiting.add(done);
        release();
      }),
    refresh() {
      if (dead) return api;
      if (isBatching) takeMarkup();
      else observers.takeChanges();
      update('set');
      return api;
    },
    batch(run) {
      if (dead || isBatching) {
        run();
        return api;
      }
      isBatching = true;
      try {
        takeMarkup();
        run();
      } finally {
        isBatching = false;
        const wasDue = isDue;
        isDue = false;
        if (wasDue) update('set');
      }
      return api;
    },
    destroy() {
      if (dead) return;
      dead = true;
      stopReports();
      off.abort();
      motion.stop();
      light.stop();
      marks.stop();
      observers.stop();
      tools.hide();
      ledger.restore();
      walls.delete(el);
      release();
    },
  };

  walls.set(el, api);
  update('init');
  if (!dead) observers.observeSize();
  queueMicrotask(() => {
    isNew = false;
  });
  return api;
}

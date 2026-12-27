import type { ResolvedWall } from '@tiles-kit/themes';
import { adopt, createModel, load, openTile, save, setEditing } from '../../arrangement/index';
import type { Model, Saved, SavedInput } from '../../arrangement/index';
import type { Sizes } from '../../layout/types';
import { createMotion, frames, mark, retarget, step } from '../../motion/index';
import type { Frame, MotionState } from '../../motion/index';
import { plan as makePlan } from '../../plan/index';
import type { Plan, Target, TileSpec } from '../../plan/index';
import type { Settings } from '../../settings';
import type { ScrollLock } from '../layout/scroller';
import { WallError, createReporter } from './errors';
import { createFocusKeeper, elementOf } from './host';
import { createInput } from './input';
import type { Input } from './input';
import { LABELS } from './labels';
import type { Labels } from './labels';
import { createMarks } from './marks';
import type { Marks } from './marks';
import { createMembers, orderOf } from './members';
import type { Member, Members } from './members';
import { agree, same } from './same';
import { readLimits, readSettings, readTile } from './settings';
import type { WallSettings } from './settings';

export interface WallItem<Id extends string = string> {
  x: number;
  y: number;
  w: number;
  h: number;
  host: Id | null;
}

export interface WallInfo<Id extends string = string> {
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
  order: Id[];
  missing: Id[];
  items: Record<string, WallItem<Id>>;
}

export interface WallApi<Id extends string = string> {
  readonly element: unknown;
  readonly opened: Id | null;
  open(id: Id | null): void;
  save(): Saved;
  load(saved: SavedInput | null | undefined): void;
  info(): WallInfo<Id> | null;
  settled(): Promise<void>;
  refresh(): void;
}

export interface WallState<Id extends string = string> {
  editing?: boolean | undefined;
  opened?: Id | null | undefined;
  onOpenedChange?: ((id: Id | null) => void) | undefined;
  onOrderChange?: ((order: Id[]) => void) | undefined;
  sizes?: Sizes | undefined;
  onSizesChange?: ((sizes: Sizes) => void) | undefined;
  onLayout?: ((info: WallInfo<Id>) => void) | undefined;
  onRest?: (() => void) | undefined;
  onError?: ((error: WallError) => void) | undefined;
}

export interface WallInput extends WallState {
  settings: WallSettings;
  theme: Partial<ResolvedWall>;
  calm: boolean;
  order?: readonly string[] | undefined;
  locks: () => readonly (ScrollLock | null | undefined)[];
}

export interface WallView {
  readonly width: number;
  readonly height: number;
  readonly entries: readonly string[];
  readonly selected: string | null;
}

export interface TileView {
  readonly w: number;
  readonly h: number;
  readonly r: readonly number[];
  readonly full: boolean;
  readonly away: boolean;
  readonly alt: boolean;
  readonly editing: boolean;
  readonly selected: boolean;
  readonly marked: boolean;
}

export interface Core {
  readonly motion: MotionState;
  readonly members: Members;
  readonly settings: Settings | null;
  readonly plan: Plan | null;
  readonly live: boolean;
  readonly calm: boolean;
  model: Model;
  order(): readonly string[];
  replan(): void;
  still(): void;
  arrange(): void;
  saved(): void;
  show(): void;
  paint(): void;
  run(): void;
  follow(id: string): void;
  say(write: (labels: Labels) => string): void;
  lock(on: boolean): void;
}

export interface Stage {
  readonly api: WallApi;
  readonly input: Input;
  readonly marks: Marks;
  add(member: Member): () => void;
  touch(): void;
  repaint(member: Member): void;
  grip(paint: ((frame: Frame) => void) | null): void;
  hear(tell: ((text: string) => void) | null): void;
  focus(id: string, seen: boolean): void;
  blur(): void;
  collapse(): void;
  hover(id: string, pageX: number, pageY: number): void;
  labels(): Labels;
  subscribe(listener: () => void): () => void;
  view(): WallView;
  tile(id: string): TileView | null;
  mount(room: () => unknown, left: () => number): void;
  measure(width: number): void;
  sync(turn: number, entries: readonly string[], width: number): void;
  destroy(): void;
}

type Reason = 'resize' | 'change';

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

const EMPTY: WallView = { width: 0, height: 0, entries: [], selected: null };

export function createStage(read: () => WallInput, recheck: () => void): Stage {
  const motion = createMotion();
  const members = createMembers();
  const marks = createMarks();
  const report = createReporter(() => read().onError);
  const keeper = createFocusKeeper();
  const listeners = new Set<() => void>();
  const waiting = new Set<() => void>();
  let model = createModel();
  let settings: Settings | null = null;
  let plan: Plan | null = null;
  let room: () => unknown = () => null;
  let seenLeft: () => number = () => 0;
  let left: number | null = null;
  let paintGrip: ((frame: Frame) => void) | null = null;
  let tell: ((text: string) => void) | null = null;
  let view = EMPTY;
  let tiles = new Map<string, TileView>();
  let entries: readonly string[] = [];
  let shown: readonly string[] = [];
  let specs: readonly TileSpec[] = [];
  let width = 0;
  let isLive = false;
  let isNew = true;
  let isBatching = false;
  let isDue = false;
  let isResized = false;
  let isQueued = false;
  let isMatching = false;
  let isAwaited = false;
  let seenSizes: Sizes = {};
  let given: unknown = null;
  let seen: unknown = null;
  let matched = '';
  let follow: string | null = null;
  let frame = 0;
  let last = 0;

  const labels = (): Labels => {
    const own = Object.entries(read().settings.labels ?? {}).filter(([, text]) => text !== undefined);
    return { ...LABELS, ...Object.fromEntries(own) };
  };
  const nameOf = (id: string) => members.tiles.get(id)?.name() ?? id;

  const release = () => {
    if (isLive && (motion.moving || frame)) return;
    for (const done of waiting) done();
    waiting.clear();
  };

  const paint = () => {
    if (!isLive || !settings) return;
    const { changed, frames: all } = frames(motion, settings);
    const now = new Set(changed);
    for (const one of all) {
      if (!now.has(one.id)) continue;
      members.tiles.get(one.id)?.paint(one, false);
      if (one.id === model.selected) paintGrip?.(one);
    }
    marks.sync(motion);
  };

  const tick = (now: number) => {
    const dt = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    frame = 0;
    if (!settings) return;
    step(motion, dt, settings);
    paint();
    if (motion.moving) {
      run();
      return;
    }
    last = 0;
    if (follow !== null)
      elementOf(members.tiles.get(follow)?.host())?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    follow = null;
    read().onRest?.();
    release();
  };

  const run = () => {
    if (isLive) frame ||= requestAnimationFrame(tick);
  };

  const viewOf = (target: Target): TileView => ({
    w: Math.max(1, target.box[2] - target.box[0]),
    h: Math.max(1, target.box[3] - target.box[1]),
    r: target.r,
    full: target.full,
    away: target.away,
    alt: members.isAlt(target.id),
    editing: model.editing,
    selected: model.editing && model.opened === null && model.selected === target.id,
    marked: motion.marked === target.id,
  });

  const show = () => {
    const next: WallView = {
      width: plan?.width ?? 0,
      height: plan?.height ?? 0,
      entries: members.entriesIn(shown),
      selected: model.editing && model.opened === null ? model.selected : null,
    };
    let isSame = same(view, next);
    if (!isSame) view = next;
    const nextTiles = new Map<string, TileView>();
    for (const target of plan?.targets ?? []) {
      const before = tiles.get(target.id);
      const now = viewOf(target);
      const kept = before && same(before, now) ? before : now;
      nextTiles.set(target.id, kept);
      if (kept !== before) isSame = false;
    }
    if (nextTiles.size !== tiles.size) isSame = false;
    tiles = nextTiles;
    if (!isSame) for (const listener of [...listeners]) listener();
  };

  const collect = () => {
    const before = members.ids;
    members.collect(entries);
    const now = members.ids;
    if (same(before, now)) return;
    model = adopt(model, before, now);
    const base = motion.drag && read().order === undefined ? { ...model, order: [...shown] } : model;
    shown = read().order === undefined ? orderOf(base, members) : now;
  };

  const readSpecs = (faults: WallError[]) =>
    [...members.tiles.values()].map((member): TileSpec => {
      const { id, slot, area, ...options } = member.spec();
      const told = (message: string) => void faults.push(new WallError('invalid-value', message, [id]));
      return { id, slot, area, ...readTile(options, id, told) };
    });

  const update = (why: Reason) => {
    if (!isLive) return;
    if (isBatching) {
      isDue = true;
      return;
    }
    const input = read();
    const faults: WallError[] = [];
    const told = (message: string) => void faults.push(new WallError('invalid-value', message));
    const now = readSettings(input.settings, input.theme, told);
    const limits = readLimits(input.settings, told);
    settings = now;
    if (why !== 'resize') {
      collect();
      for (const id of members.repeated)
        faults.push(new WallError('duplicate-id', `tiles-kit: two tiles share the id "${id}"`, [id]));
      specs = readSpecs(faults);
    }
    if (!width) return;
    const before = plan;
    let next: Plan;
    try {
      next = makePlan({ specs, width, settings: now, model, ...limits });
    } catch (error) {
      report('plan', [new WallError('areas', error instanceof Error ? error.message : String(error))]);
      return;
    }
    plan = next;
    if (!before)
      void Promise.resolve().then(() => {
        isNew = false;
      });
    const steady = why === 'resize' && before?.cols === next.cols;
    const jump = !before || isNew || input.calm || (steady && !motion.moving);
    const at = seenLeft();
    const shift = left === null || jump || steady ? 0 : left - at;
    left = at;
    retarget(motion, next, now, { jump, shift, ride: steady });
    gestures.forget();
    show();
    paint();
    if (motion.moving) run();
    input.onLayout?.(describe(next));
    if (isAwaited && members.tiles.has(input.opened!)) recheck();
    const opened = next.opened;
    if (before?.opened !== undefined && before.opened !== opened) tellOpened(opened);
    if (why !== 'resize') report('markup', faults);
    report('plan', []);
  };

  const tellOpened = (id: string | null) => {
    const { opened, onOpenedChange } = read();
    if (id === opened) return;
    onOpenedChange?.(id);
    if (opened !== undefined) recheck();
  };

  const arrange = () => {
    const { order: held, onOrderChange } = read();
    const order = orderOf(model, members);
    if (same(order, shown)) return;
    if (held === undefined) {
      shown = order;
      show();
      onOrderChange?.([...order]);
      return;
    }
    if (isMatching) return;
    onOrderChange?.(order);
    recheck();
  };

  const saved = () => {
    const { sizes, onSizesChange } = read();
    const now = save(model, members.ids).sizes;
    if (same(seenSizes, now)) return;
    seenSizes = now;
    onSizesChange?.(now);
    if (sizes) recheck();
  };

  const say = (write: (text: Labels) => string) => tell?.(write(labels()));

  const open = (id: string | null) => {
    if (!isLive) return;
    const isUnknown = id !== null && !members.tiles.has(id);
    report(
      'open',
      isUnknown ? [new WallError('unknown-tile', `tiles-kit: open("${id}"): the wall has no such tile`, [id])] : [],
    );
    if (isUnknown || id === model.opened) return;
    gestures.release();
    const before = model.opened;
    if (id === before) return;
    model = openTile(model, id);
    update('change');
    const name = nameOf(id ?? before!);
    if (id === null) keeper.leave();
    else keeper.enter(room(), members.tiles.get(id)?.host());
    say((text) => (id === null ? text.closed(name) : text.opened(name)));
  };

  const put = (input: SavedInput | null | undefined) => {
    const next = load(model, input);
    model = next.order ? next : { ...next, order: [...members.firstOrder] };
    update('change');
    arrange();
  };

  const edit = (on: boolean) => {
    if (on === model.editing) return;
    if (!on) gestures.release();
    model = setEditing(model, members.ids, on);
    show();
  };

  const match = ({ order, sizes, opened }: WallInput, wasOpened: string | null) => {
    isAwaited = false;
    if (!order && !sizes && opened === undefined) return;
    isAwaited = typeof opened === 'string' && !members.tiles.has(opened);
    const held = sizes && load(createModel(), { sizes }).sizes;
    if (held) seenSizes = held;
    const now = save(model, members.ids);
    if ((order && !agree(now.order, order)) || (held && !same(now.sizes, held))) {
      isMatching = true;
      try {
        put({ order: order ?? now.order, sizes: held ?? now.sizes });
      } finally {
        isMatching = false;
      }
    }
    const hasLeft = wasOpened === opened && model.opened !== opened;
    if (opened !== undefined && !isAwaited && !hasLeft && model.opened !== opened) open(opened);
  };

  const batch = (change: () => void) => {
    isBatching = true;
    try {
      change();
    } finally {
      isBatching = false;
    }
    const why = isDue ? 'change' : 'resize';
    if (!isDue && !isResized) return;
    isDue = isResized = false;
    update(why);
  };

  const core: Core = {
    motion,
    members,
    get settings() {
      return settings;
    },
    get plan() {
      return plan;
    },
    get live() {
      return isLive;
    },
    get calm() {
      return read().calm;
    },
    get model() {
      return model;
    },
    set model(next) {
      model = next;
    },
    order: () => shown,
    replan: () => update('change'),
    still() {
      if (plan && settings) retarget(motion, plan, settings, { jump: true });
    },
    arrange,
    saved,
    show,
    paint,
    run,
    follow(id) {
      follow = id;
    },
    say,
    lock(on) {
      for (const scroll of read().locks()) scroll?.setNativeProps?.({ scrollEnabled: !on });
    },
  };
  const gestures = createInput(core);

  const api: WallApi = {
    get element() {
      return room();
    },
    get opened() {
      return model.opened;
    },
    open,
    save: () => save(model, members.ids),
    load(input) {
      if (!isLive) return;
      put(input);
      const now = save(model, members.ids).sizes;
      const isKnown = same(seenSizes, now);
      seenSizes = now;
      const { sizes, onSizesChange } = read();
      if (isKnown || !sizes) return;
      onSizesChange?.(now);
      recheck();
    },
    info: () => (plan ? describe(plan) : null),
    settled: () =>
      new Promise((done) => {
        waiting.add(done);
        release();
      }),
    refresh: () => update('change'),
  };

  const flush = () => {
    if (!isLive) return;
    collect();
    const now = { specs: readSpecs([]), repeated: [...members.repeated] };
    if (same(now, seen)) return;
    seen = now;
    update('change');
  };

  const touch = () => {
    if (isQueued) return;
    isQueued = true;
    void Promise.resolve().then(() => {
      isQueued = false;
      flush();
    });
  };

  return {
    api,
    input: gestures,
    marks,
    add(member) {
      const leave = members.add(member);
      touch();
      return () => {
        leave();
        touch();
      };
    },
    touch,
    repaint(member) {
      const now = motion.tiles.find((tile) => tile.id === member.id)?.frame;
      if (now && members.tiles.get(member.id) === member) member.paint(now, true);
    },
    grip(next) {
      paintGrip = next;
      const now = motion.tiles.find((tile) => tile.id === model.selected)?.frame;
      if (now) next?.(now);
    },
    hear(next) {
      tell = next;
    },
    focus(id, seen) {
      if (seen) mark(motion, id);
      if (model.editing && !motion.drag && model.selected !== id) model = { ...model, selected: id };
      show();
      paint();
    },
    blur() {
      if (motion.marked === null) return;
      mark(motion, null);
      show();
      paint();
    },
    collapse: () => open(null),
    hover(id, pageX, pageY) {
      if (!settings?.tilt) return;
      const box = elementOf(room())?.getBoundingClientRect();
      if (box) gestures.lean(id, pageX - box.left, pageY - box.top);
    },
    labels,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    view: () => view,
    tile: (id) => tiles.get(id) ?? null,
    mount(next, nextLeft) {
      room = next;
      seenLeft = nextLeft;
      left = null;
      isLive = true;
      matched = '';
      given = null;
    },
    measure(next) {
      const now = Math.max(0, next);
      if (!now || now === width) return;
      const isFirst = !width;
      width = now;
      update(isFirst ? 'change' : 'resize');
    },
    sync(turn, nextEntries, nextWidth) {
      const wasOpened = model.opened;
      const input = read();
      const { labels: _, ...options } = input.settings;
      const state = JSON.stringify({ order: input.order, sizes: input.sizes, opened: input.opened, turn });
      batch(() => {
        entries = nextEntries;
        if (nextWidth && nextWidth !== width) {
          isDue ||= !width;
          isResized = true;
          width = nextWidth;
        }
        const next = { options, theme: input.theme };
        if (!same(given, next)) {
          given = next;
          isDue = true;
        }
        flush();
        edit(input.editing ?? false);
        if (matched !== state || isAwaited) match(input, wasOpened);
        matched = state;
      });
      show();
    },
    destroy() {
      isLive = false;
      gestures.cancel();
      cancelAnimationFrame(frame);
      frame = last = 0;
      release();
    },
  };
}

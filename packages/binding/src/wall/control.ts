import { wall } from '@tiles-kit/core';
import type { Saved, SavedInput, Sizes, Wall, WallError, WallInfo } from '@tiles-kit/core';
import { createModel, load } from '@tiles-kit/core/engine';
import { forward, outline, same, snapshot } from '../same';
import type { WallSettings } from './options';
import { createTileRegistry } from './registry';
import type { TileRegistry } from './registry';

export interface WallApi<Id extends string = string> {
  readonly element: HTMLElement;
  readonly opened: Id | null;
  open(id: Id | null): void;
  save(): Saved<Id>;
  load(saved: SavedInput<Id> | null | undefined): void;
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
  order?: readonly string[] | undefined;
  mutable?: boolean | undefined;
}

export interface WallControl {
  readonly registry: TileRegistry;
  readonly api: WallApi | null;
  mount(el: HTMLElement): void;
  sync(turn?: number): void;
  destroy(): void;
}

interface Live {
  readonly stage: Wall;
  readonly api: WallApi;
  readonly off: AbortController;
  given: unknown;
  matched: { editing: boolean; state: string };
}

const always = () => true;
const readable = (sizes: Sizes) => load(createModel(), { sizes }).sizes;

function summary({ settings, mutable }: WallInput): unknown {
  const flat = { ...settings, labels: settings.labels && outline(settings.labels, always) };
  return mutable ? snapshot(flat) : flat;
}

function agree(a: readonly string[], b: readonly string[]): boolean {
  const known = a.filter((id) => b.includes(id));
  return b.filter((id) => a.includes(id)).every((id, i) => id === known[i]);
}

const apiOf = (stage: Wall, loaded: () => void): WallApi => ({
  element: stage.element,
  get opened() {
    return stage.opened;
  },
  open(id) {
    stage.open(id);
  },
  save: () => stage.save(),
  load(saved) {
    stage.load(saved);
    loaded();
  },
  info: () => stage.info(),
  settled: () => stage.settled(),
  refresh() {
    stage.refresh();
  },
});

export function createWallControl(read: () => WallInput, recheck: () => void): WallControl {
  let live: Live | null = null;
  let seenSizes: Sizes = {};
  let isMatching = false;
  let isAwaited = false;
  const registry = createTileRegistry(() => void live?.stage.refresh());

  const wanted = (): WallSettings => {
    const { settings } = read();
    return { ...settings, labels: settings.labels && forward(settings.labels, always, () => read().settings.labels) };
  };

  const loaded = (stage: Wall) => {
    const { sizes } = stage.save();
    const isKnown = same(seenSizes, sizes);
    seenSizes = sizes;
    if (isKnown || !read().sizes) return;
    read().onSizesChange?.(sizes);
    recheck();
  };

  const hear = (el: HTMLElement, signal: AbortSignal) => {
    const listen = <K extends keyof HTMLElementEventMap>(name: K, run: (event: HTMLElementEventMap[K]) => void) =>
      el.addEventListener(name, (event) => event.target === el && run(event), { signal });

    listen('tk-layout', ({ detail }) => {
      registry.clean();
      read().onLayout?.(detail);
      if (isAwaited && detail.order.includes(read().opened!)) recheck();
    });
    listen('tk-rest', () => read().onRest?.());
    listen('tk-error', (event) => {
      const { onError } = read();
      if (!onError) return;
      event.preventDefault();
      onError(event.detail.error);
    });
    listen('tk-open', ({ detail }) => {
      if (detail.id === read().opened) return;
      read().onOpenedChange?.(detail.id);
      if (read().opened !== undefined) recheck();
    });
    listen('tk-order', (event) => {
      const isControlled = read().order !== undefined;
      if (isControlled) event.preventDefault();
      if (isControlled && isMatching) return;
      read().onOrderChange?.(event.detail.order);
      if (isControlled) recheck();
    });
    listen('tk-save', ({ detail }) => {
      if (same(seenSizes, detail.sizes)) return;
      seenSizes = detail.sizes;
      read().onSizesChange?.(detail.sizes);
      if (read().sizes) recheck();
    });
  };

  const match = (stage: Wall, { order, sizes, opened }: WallInput, wasOpened: string | null) => {
    isAwaited = false;
    if (!order && !sizes && opened === undefined) return;
    const saved = stage.save();
    isAwaited = typeof opened === 'string' && !saved.order.includes(opened);
    const held = sizes && readable(sizes);
    if (held) seenSizes = held;
    if ((order && !agree(saved.order, order)) || (held && !same(saved.sizes, held))) {
      isMatching = true;
      try {
        stage.load({ order: order ?? saved.order, sizes: held ?? saved.sizes });
      } finally {
        isMatching = false;
      }
    }
    const hasLeft = wasOpened === opened && stage.opened !== opened;
    if (opened !== undefined && !isAwaited && !hasLeft && stage.opened !== opened) stage.open(opened);
  };

  const destroy = () => {
    const old = live;
    if (!old) return;
    old.off.abort();
    old.stage.destroy();
    live = null;
  };

  return {
    registry,
    get api() {
      return live?.api ?? null;
    },
    mount(el) {
      destroy();
      const off = new AbortController();
      hear(el, off.signal);
      let stage: Wall;
      try {
        stage = wall(el, { ...wanted(), tiles: registry.tiles });
      } catch (error) {
        off.abort();
        throw error;
      }
      seenSizes = {};
      live = {
        stage,
        off,
        api: apiOf(stage, () => loaded(stage)),
        given: summary(read()),
        matched: { editing: false, state: '' },
      };
    },
    sync(turn = 0) {
      const now = live;
      if (!now) return;
      const { stage } = now;
      const wasOpened = stage.opened;
      stage.batch(() => {
        const input = read();
        const next = summary(input);
        if (!same(now.given, next)) {
          now.given = next;
          stage.set(wanted());
        }
        const { editing = false, order, sizes, opened } = input;
        const last = now.matched;
        const state = JSON.stringify({ order, sizes, opened, turn });
        now.matched = { editing, state };
        if (last.editing !== editing) stage.edit(editing);
        if (last.state !== state || isAwaited) match(stage, input, wasOpened);
        registry.flush();
      });
    },
    destroy,
  };
}

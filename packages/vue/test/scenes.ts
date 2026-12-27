import { KeepAlive, Suspense, defineComponent, h, onMounted, ref, shallowRef, watch } from 'vue';
import type { Component } from 'vue';
import { extendTheme, flaps, masonry } from '@tiles-kit/themes';
import type { ThemeDefinition } from '@tiles-kit/themes';
import {
  Bars,
  Button,
  Dialog,
  Field,
  Input,
  List,
  ListRow,
  Menu,
  MenuItem,
  Notifications,
  Progress,
  Ring,
  Slider,
  Tabs,
  Textarea,
  Theme,
  Tile,
  Tooltip,
  Wall,
  useNotifications,
} from '../src/index';
import type { Cuts, DialogApi, FieldApi, Sizes, TileSize, WallApi, WallError, WallInfo } from '../src/index';
import { count, give, log, page, useScene } from './page';

interface BoardState {
  order: string[];
  tiles: Record<string, TileSize>;
  cuts: Record<string, Cuts>;
  sizes: Sizes | undefined;
  opened: string | null | undefined;
  gap: number | undefined;
  editing: boolean;
  refuse: boolean;
  round: number;
  labelled: boolean;
  tone: 'a' | 'b';
}

const START: BoardState = {
  order: ['clock', 'mail', 'map', 'notes'],
  tiles: { clock: { w: 2, h: 2 }, mail: { w: 2, h: 1 } },
  cuts: {},
  sizes: undefined,
  opened: undefined,
  gap: 10,
  editing: true,
  refuse: false,
  round: 0,
  labelled: false,
  tone: 'a',
};

const Card = defineComponent({
  props: { id: { type: String, required: true } },
  setup:
    ({ id }, { slots }) =>
    () =>
      h(Tile, { id }, () => h('b', slots['default']?.())),
});

const keepStage = (stage: unknown) => {
  page.stage = stage as WallApi | null;
};

const board = (start: Partial<BoardState> = {}) =>
  defineComponent(() => {
    const state = useScene<BoardState>({ ...START, ...start });
    const own = shallowRef<Partial<Pick<BoardState, 'order' | 'sizes' | 'opened'>>>({});
    const layouts = ref(0);
    for (const key of ['order', 'sizes', 'opened'] as const)
      watch(
        () => state.value[key],
        () => {
          const { [key]: _, ...rest } = own.value;
          own.value = rest;
        },
        { flush: 'sync' },
      );
    const accept = (next: typeof own.value) => {
      if (!state.value.refuse) own.value = { ...own.value, ...next };
    };
    return () => {
      const { order, tiles, cuts, sizes, opened, gap, editing, labelled, tone } = state.value;
      void layouts.value;
      return h(
        Wall,
        {
          cols: 4,
          gap,
          editing,
          order: own.value.order ?? order,
          'onUpdate:order': (next: string[]) => {
            log(`order ${next.join()}`);
            accept({ order: next });
          },
          sizes: sizes && (own.value.sizes ?? sizes),
          'onUpdate:sizes': (next: Sizes) => {
            log(`sizes ${JSON.stringify(next)}`);
            accept({ sizes: next });
          },
          opened: opened === undefined ? undefined : 'opened' in own.value ? own.value.opened : opened,
          'onUpdate:opened': (id: string | null) => {
            log(`opened ${id}`);
            accept({ opened: id });
          },
          onLayout: (info: WallInfo) => {
            count(info);
            if (labelled) layouts.value++;
          },
          onError: (error: WallError) => log(`${error.code} ${error.message}`),
          labels: labelled ? { tile: `tile ${tone}`, moved: (name: string) => `${name} moved ${tone}` } : undefined,
          ref: keepStage,
          style: { width: '430px' },
        },
        {
          tile: ({ id }: { id: string }) =>
            h(
              Card,
              { key: id, id, size: tiles[id] && { ...tiles[id] }, cut: cuts[id] && { ...cuts[id] }, tone },
              () => id,
            ),
        },
      );
    };
  });

const Grower = defineComponent(() => {
  const size = shallowRef<TileSize>({ w: 1, h: 1 });
  give({ grow: (next: TileSize) => void (size.value = next) });
  return () => h(Tile, { id: 'grower', size: size.value });
});

const Plain = defineComponent(() => {
  const state = useScene({ ids: ['a', 'b', 'c'] });
  return () =>
    h(
      Wall,
      {
        cols: 3,
        gap: 10,
        editing: true,
        'onUpdate:order': (order: string[]) => log(`order ${order.join()}`),
        'onUpdate:sizes': (sizes: Sizes) => log(`sizes ${JSON.stringify(sizes)}`),
        onLayout: count,
        onError: (error: WallError) => log(`${error.code} ${error.tiles.join()}`),
        ref: keepStage,
        style: { width: '320px' },
      },
      () => [state.value.ids.map((id, i) => h(Tile, { key: i, id, size: { w: i === 3 ? 2 : 1, h: 1 } })), h(Grower)],
    );
});

const gate =
  typeof window === 'undefined'
    ? Promise.resolve()
    : new Promise<void>((done) => {
        page.release = done;
      });

const LateTile = defineComponent({
  async setup() {
    onMounted(() => log('late'));
    await gate;
    return () =>
      h(
        Tile,
        {
          id: 'late',
          size: { w: 2, h: 1, upTo: { 4: { w: 3, h: 1 } } },
          cut: { br: { w: 1, h: 1 } },
          style: { color: 'red' },
        },
        () => 'late',
      );
  },
});

const Late = defineComponent(
  () => () =>
    h(Wall, { cols: 4, gap: 10, editing: true, onLayout: count, style: { width: '430px' } }, () => [
      h(Tile, { id: 'first', size: { w: 1, h: 1 } }),
      h(Suspense, null, { default: () => h(LateTile) }),
    ]),
);

const SlowTile = defineComponent({
  async setup() {
    await gate;
    return () => h(Tile, { id: 'slow' });
  },
});

const Awaited = defineComponent(() => {
  const state = useScene({ more: false, slow: false, opened: 'mail' as string | null, gap: 10 });
  return () => {
    const { more, slow, opened, gap } = state.value;
    return h(
      Wall,
      {
        cols: 4,
        gap,
        opened,
        'onUpdate:opened': (id: string | null) => log(`opened ${id}`),
        onLayout: count,
        onError: (error: WallError) => log(error.code),
        ref: keepStage,
        style: { width: '430px' },
      },
      () => [
        h(Tile, { id: 'first' }),
        more ? h(Tile, { id: 'mail' }) : null,
        slow ? h(Suspense, null, { default: () => h(SlowTile) }) : null,
      ],
    );
  };
});

const Described = defineComponent(() => {
  const state = useScene<{ hint: string | null; error: string | null; name: boolean }>({
    hint: null,
    error: 'Bad',
    name: false,
  });
  return () => {
    const { hint, error, name } = state.value;
    return [
      h(Field, { label: 'Hinted', hint: hint ?? undefined, error }, () => h(Input, { 'data-test': 'hinted' })),
      h(Field, { label: 'Tipped', hint: 'Help', error }, () =>
        h(Tooltip, { text: 'tip', label: name }, () => h(Input, { 'data-test': 'tipped' })),
      ),
    ];
  };
});

const Teller = defineComponent({
  props: { name: { type: String, required: true } },
  setup({ name }) {
    const { show } = useNotifications();
    const tell = () => show({ title: name, duration: 0, onClose: (why) => log(`${name} ${why}`) });
    return () => h(Button, { onClick: tell }, () => name);
  },
});

const Shared = defineComponent(() => {
  const state = useScene({ one: true, two: true, max: 1, label: 'Second' });
  return () => {
    const { one, two, max, label } = state.value;
    return [
      one ? h(Notifications, { max, label: 'First' }, () => h(Teller, { name: 'one' })) : null,
      two ? h(Notifications, { label }, () => h(Teller, { name: 'two' })) : null,
    ];
  };
});

const PressTile = defineComponent(
  () => () =>
    h(Wall, { cols: 2, style: { width: '300px' } }, () => [
      h(
        Tile,
        { id: 'add', label: 'Alarm', tone: 'b', 'aria-label': 'Add an alarm', onPress: () => log('press') },
        () => '+',
      ),
      h(Tile, { id: 'still', 'aria-label': 'Quiet' }, () => 'text'),
    ]),
);

const spaced = extendTheme(masonry, { name: 'masonry', wall: { gap: 33 } });
const THEMES: Record<string, ThemeDefinition> = { masonry, spaced, flaps };

const Themes = defineComponent(() => {
  const state = useScene({ first: 'masonry', shown: true });
  return () => [
    h(Theme, { id: 'one', theme: THEMES[state.value.first]!, page: true }, () =>
      h(Wall, { cols: 2, onLayout: count, style: { width: '300px' } }, () => [
        h(Tile, { id: 'a' }),
        h(Tile, { id: 'b' }),
      ]),
    ),
    h(Theme, { id: 'two', theme: masonry, mode: 'dark' }),
    state.value.shown ? h(Theme, { id: 'three', theme: flaps }, () => h(Theme, { id: 'four', theme: masonry })) : null,
  ];
});

const Trigger = defineComponent({
  props: { round: { type: Number, required: true } },
  setup: (props) => () => h('button', { key: props.round, type: 'button' }, 'trigger'),
});

const Link = defineComponent({
  props: { href: { type: String, required: true } },
  setup:
    (props, { slots }) =>
    () =>
      h('a', { 'data-router': '', href: props.href }, slots['default']?.()),
});

interface PartsState {
  round: number;
  dialog: boolean;
  keep: boolean;
  dismiss: boolean | undefined;
  max: number | undefined;
  count: boolean;
  locale: string | undefined;
  waiting: string | undefined;
  value: number | null;
  look: 'rows' | undefined;
  select: boolean;
  place: 'top' | 'bottom' | undefined;
  tone: 'a' | 'b' | undefined;
  manual: boolean;
  format: boolean;
  control: 'input' | 'other' | 'none';
}

const Shout = defineComponent(() => {
  const { show } = useNotifications();
  const tell = () => show({ title: 'Saved', duration: 0, onClose: (why) => log(`note ${why}`) });
  return () => h(Button, { onClick: tell }, () => 'notify');
});

const Parts = defineComponent(() => {
  const state = useScene<PartsState>({
    round: 0,
    dialog: false,
    keep: false,
    dismiss: undefined,
    max: 5,
    count: true,
    locale: 'de',
    waiting: 'Waiting',
    value: 0.5,
    look: undefined,
    select: true,
    place: undefined,
    tone: 'a',
    manual: false,
    format: true,
    control: 'input',
  });
  const closed = ref(0);
  const field = ref<FieldApi | null>(null);
  const box = ref<DialogApi | null>(null);
  give({
    field: {
      get control() {
        return field.value?.control;
      },
    },
    box: {
      get element() {
        return box.value!.element;
      },
      get isOpen() {
        return box.value!.isOpen;
      },
    },
  });
  return () => {
    const now = state.value;
    return h(Notifications, { place: now.place, tone: now.tone }, () => [
      h(Shout),
      h(
        Dialog,
        {
          open: now.dialog && (now.keep || closed.value < now.round),
          dismiss: now.dismiss,
          ref: box,
          onClose: (value: string) => {
            log(`close ${value || 'none'}`);
            closed.value = now.round;
          },
          title: 'Box',
        },
        () => h('button', { type: 'button' }, 'inside'),
      ),
      h(Field, { label: 'Named', ref: field, error: now.round > 1 ? 'Wrong' : null }, () => [
        now.control === 'input' ? h(Input, { key: 'a', 'data-test': 'one' }) : null,
        now.control === 'other' ? h(Input, { key: 'b', 'data-test': 'two' }) : null,
      ]),
      h(Field, { label: 'Text' }, () =>
        h(Textarea, { id: 'text', max: now.max, count: now.count, defaultValue: 'seven!!' }),
      ),
      h(Field, { label: 'Level' }, () =>
        h(Slider, {
          id: 'level',
          defaultValue: 20,
          format: now.format ? (n: number) => `${n} dB` : undefined,
        }),
      ),
      h(Tooltip, { text: 'tip', delay: 0 }, () => h(Trigger, { round: now.round })),
      h(Progress, {
        id: 'done',
        label: 'Done',
        max: 1,
        value: now.value,
        format: { style: 'percent', minimumFractionDigits: 1 },
        locale: now.locale,
        waiting: now.waiting,
      }),
      h(Ring, { label: 'Ring', value: 3, max: 4, format: (value: number, max: number) => `${value} of ${max}` }),
      h(Progress, { label: 'Unknown language', value: 5 }),
      h(Bars<{ label: string; value: number; day: string }>, {
        label: 'Days',
        look: now.look,
        data: [
          { label: 'Mon', value: 1, day: 'mo' },
          { label: 'Tue', value: 2, day: 'tu' },
        ],
        onSelect: now.select ? ({ day }: { day: string }) => log(`day ${day}`) : undefined,
      }),
      h(Tabs, {
        label: 'Tabs',
        manual: now.manual,
        items: [
          { id: 'x', label: 'x', content: 'x content' },
          { id: 'y', label: 'y', content: 'y content' },
        ],
        'onUpdate:selected': (id: string) => log(`tab ${id}`),
      }),
      h(Button, { as: Link, href: '#there', look: 'hot' }, () => 'linked'),
      h(List, null, () => [
        h(ListRow, { as: Link, href: '#row', class: 'mine', current: true }, () => 'row link'),
        h(ListRow, { onClick: () => log('row'), disabled: true, id: 'off' }, () => 'row off'),
        h(ListRow, { id: 'plain' }, () => 'row plain'),
      ]),
    ]);
  };
});

const Layers = defineComponent({
  setup: () => {
    const [open, menu] = [ref(false), ref(false)];
    give({ layers: { open, menu } });
    const follow = (name: string, state: typeof open) => (next: boolean) => {
      log(`${name} ${next}`);
      state.value = next;
    };
    return () => [
      h(Dialog, { title: 'Kept', open: open.value, 'onUpdate:open': follow('dialog', open) }, () => h('button', 'In')),
      h(
        Menu,
        { open: menu.value, 'onUpdate:open': follow('menu', menu) },
        { trigger: () => h(Button, null, () => 'More'), default: () => h(MenuItem, null, () => 'Item') },
      ),
    ];
  },
});

const Kept = defineComponent(() => {
  const state = useScene({ on: true });
  return () => h(KeepAlive, null, () => (state.value.on ? h(Layers) : null));
});

const Resets = defineComponent(() => {
  const state = useScene({ note: 'start' as string | null });
  return () =>
    h('form', [
      h(Field, { label: 'Note' }, () =>
        h(Textarea, {
          modelValue: state.value.note,
          'onUpdate:modelValue': (note: string) => (state.value = { note }),
          max: 9,
          count: true,
        }),
      ),
      h('button', { type: 'reset' }, 'Reset'),
    ]);
});

const Doubled = defineComponent(() => () => h(Field, { label: 'Two' }, () => [h(Input), h(Input)]));

export const SCENES: Record<string, Component> = {
  board: board(),
  sized: board({ sizes: { mail: { w: 1, h: 2 } }, opened: null }),
  plain: Plain,
  late: Late,
  awaited: Awaited,
  described: Described,
  shared: Shared,
  press: PressTile,
  themes: Themes,
  parts: Parts,
  kept: Kept,
  resets: Resets,
  doubled: Doubled,
};

export const Scene = defineComponent({
  props: { name: { type: String, required: true } },
  setup:
    ({ name }) =>
    () =>
      h(SCENES[name]!),
});

import { Profiler, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ScrollView, Text, View } from 'react-native';
import { TONES, extendTheme, presets } from '@tiles-kit/themes';
import { Button, Theme, Tile, Wall } from '../../src/components/index';
import type { ScrollLock, TileProps, WallApi, WallInfo, WallSettings } from '../../src/components/index';
import type { Sizes, TileSpec } from '../../src/index';
import { log, mount } from './mount';
import { BOARD, MANY, WIDTH } from './wall.specs';

const page = globalThis as unknown as {
  layouts?: number;
  renders?: Record<string, number>;
  info?: WallInfo;
  stage?: WallApi | null;
};

function useScene<T extends object>(start: T): T {
  const [state, setState] = useState(start);
  useLayoutEffect(() => {
    Object.assign(window, {
      set: (patch: Partial<T>) => flushSync(() => setState((old) => ({ ...old, ...patch }))),
    });
  }, []);
  return state;
}

const count = (info: WallInfo) => {
  page.layouts = (page.layouts ?? 0) + 1;
  page.info = info;
};
const keep = (stage: WallApi | null) => {
  page.stage = stage;
};
const toneOf = (i: number) => TONES[i % TONES.length]!;

interface State {
  specs: TileSpec[];
  width: number;
  settings: WallSettings;
  editing: boolean;
  order: string[] | undefined;
  sizes: Sizes | undefined;
  opened: string | null | undefined;
  refuse: boolean;
  tile: Partial<TileProps>;
  round: number;
}

const START: State = {
  specs: BOARD,
  width: WIDTH,
  settings: {},
  editing: false,
  order: undefined,
  sizes: undefined,
  opened: undefined,
  refuse: false,
  tile: {},
  round: 0,
};

function Board({ start = {}, lock }: { start?: Partial<State>; lock?: () => ScrollLock }) {
  const state = useScene<State>({ ...START, ...start });
  const { specs, width, settings, editing, refuse, tile } = state;
  const [ownOrder, setOrder] = useState<string[] | null>(null);
  const [ownSizes, setSizes] = useState<Sizes | null>(null);
  const [ownOpened, setOpened] = useState<string | null | undefined>(undefined);
  const scroller = useRef<ScrollLock>(null);
  useLayoutEffect(() => setOrder(null), [state.order]);
  useLayoutEffect(() => setSizes(null), [state.sizes]);
  useLayoutEffect(() => setOpened(undefined), [state.opened]);
  useLayoutEffect(() => {
    scroller.current = lock?.() ?? null;
  }, [lock]);
  const draw = (id: string): ReactNode => {
    const i = specs.findIndex((spec) => spec.id === id);
    return (
      <Tile key={id} {...specs[i]!} tone={toneOf(i)} testID={`tile-${id}`} {...tile}>
        {id}
      </Tile>
    );
  };
  const shared = {
    ...settings,
    editing,
    sizes: state.sizes && (ownSizes ?? state.sizes),
    opened: state.opened === undefined || ownOpened === undefined ? state.opened : ownOpened,
    onOrderChange: (next: string[]) => {
      log(`order ${next.join()}`);
      if (!refuse) setOrder(next);
    },
    onSizesChange: (next: Sizes) => {
      log(`sizes ${JSON.stringify(next)}`);
      if (!refuse) setSizes(next);
    },
    onOpenedChange: (id: string | null) => {
      log(`opened ${id}`);
      if (!refuse) setOpened(id);
    },
    onLayout: count,
    onRest: () => log('rest'),
    onError: (error: { code: string; message: string }) => log(`${error.code} ${error.message}`),
    api: keep,
    scroller,
    testID: 'wall',
  };
  return (
    <View style={{ width }}>
      {state.order ? (
        <Wall {...shared} order={ownOrder ?? state.order}>
          {draw}
        </Wall>
      ) : (
        <Wall {...shared}>{specs.map(({ id }) => draw(id))}</Wall>
      )}
    </View>
  );
}

const quietly = { onOrderChange: undefined };

function Grower() {
  const [w, setW] = useState(1);
  useLayoutEffect(() => {
    Object.assign(window, { grow: (next: number) => flushSync(() => setW(next)) });
  }, []);
  return (
    <Tile id="grower" size={{ w, h: 1 }} testID="tile-grower">
      grower
    </Tile>
  );
}

const Alone = () => (
  <View style={{ width: WIDTH }}>
    <Wall onLayout={count} {...quietly}>
      <Tile id="first">first</Tile>
      <Grower />
    </Wall>
  </View>
);

const Pressing = () => {
  const { editing } = useScene({ editing: false });
  return (
    <View style={{ width: WIDTH }}>
      <Wall cols={2} editing={editing} api={keep}>
        <Tile id="add" label="Alarm" tone="b" aria-label="Add an alarm" onPress={() => log('press')} testID="tile-add">
          +
        </Tile>
        <Tile id="still" aria-label="Quiet" testID="tile-still">
          <Button onPress={() => log('inside')}>Inside</Button>
        </Tile>
      </Wall>
    </View>
  );
};

const locks: ScrollLock = {
  setNativeProps: ({ scrollEnabled }) => log(`scroll ${scrollEnabled}`),
};

const Scrolled = () => (
  <ScrollView testID="scroller" style={{ height: 500, flexGrow: 0 }}>
    <Board start={{ editing: true }} lock={() => locks} />
    <Text style={{ height: 900 }}>below</Text>
  </ScrollView>
);

const shaded = extendTheme(presets.porcelain, {
  name: 'shaded',
  tile: { body: '#112233' },
  guest: { body: '#445566' },
  page: {
    shadow: [{ dx: 0, dy: 9, color: '#123456' }],
    moving: { shadow: [{ dx: 0, dy: 3, color: '#654321' }] },
  },
});
const Shaded = () => (
  <Theme theme={shaded}>
    <Board />
  </Theme>
);

const countRender = (id: string) => {
  const renders = (page.renders ??= {});
  renders[id] = (renders[id] ?? 0) + 1;
};
const Counted = () => (
  <Profiler id="wall" onRender={countRender}>
    <Board start={{ specs: MANY, width: 800 }} />
  </Profiler>
);

const Centred = () => {
  const { width } = useScene({ width: 600 });
  return (
    <View style={{ width: 900 }}>
      <Wall api={keep} style={{ width, alignSelf: 'center' }}>
        {BOARD.map((spec, i) => (
          <Tile key={spec.id} {...spec} tone={toneOf(i)} testID={`tile-${spec.id}`} />
        ))}
      </Wall>
    </View>
  );
};

const Materials = () => (
  <View style={{ width: WIDTH }}>
    <Wall>
      {(['glass', 'frost', 'smoke', 'line', 'window'] as const).map((material) => (
        <Tile key={material} id={material} material={material} tone="a" testID={`tile-${material}`}>
          {material}
        </Tile>
      ))}
    </Wall>
  </View>
);

mount({
  board: () => <Board />,
  edited: () => <Board start={{ editing: true }} />,
  held: () => <Board start={{ editing: true, order: BOARD.map(({ id }) => id), sizes: {}, opened: null }} />,
  many: () => <Board start={{ specs: MANY, width: 800 }} />,
  alone: Alone,
  pressing: Pressing,
  scrolled: Scrolled,
  materials: Materials,
  shaded: Shaded,
  counted: Counted,
  centred: Centred,
});

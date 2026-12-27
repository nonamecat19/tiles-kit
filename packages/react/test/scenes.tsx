import { StrictMode, Suspense, use, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { flushSync } from 'react-dom';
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
import type { Cuts, DialogApi, FieldApi, Sizes, TileProps, TileSize, WallApi, WallInfo } from '../src/index';

const page = globalThis as unknown as {
  log?: string[];
  layouts?: number;
  info?: WallInfo;
  stage?: WallApi | null;
  release?: () => void;
};
export const log = (text: string) => void (page.log ??= []).push(text);
const count = (info: WallInfo) => {
  page.layouts = (page.layouts ?? 0) + 1;
  page.info = info;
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

const Card = ({ id, children, ...rest }: TileProps) => (
  <Tile id={id} {...rest}>
    <b>{children}</b>
  </Tile>
);

const keepStage = (stage: WallApi | null) => {
  page.stage = stage;
};

function Board({ start = {} }: { start?: Partial<BoardState> }) {
  const state = useScene<BoardState>({ ...START, ...start });
  const { order, tiles, cuts, sizes, opened, gap, editing, refuse, labelled, tone } = state;
  const [ownOrder, setOrder] = useState<string[] | null>(null);
  const [ownSizes, setSizes] = useState<Sizes | null>(null);
  const [ownOpened, setOpened] = useState<string | null | undefined>(undefined);
  const [layouts, setLayouts] = useState(0);
  useLayoutEffect(() => setOrder(null), [order]);
  useLayoutEffect(() => setSizes(null), [sizes]);
  useLayoutEffect(() => setOpened(undefined), [opened]);
  return (
    <Wall
      cols={4}
      gap={gap}
      editing={editing}
      order={ownOrder ?? order}
      onOrderChange={(next) => {
        log(`order ${next.join()}`);
        if (!refuse) setOrder(next);
      }}
      sizes={sizes && (ownSizes ?? sizes)}
      onSizesChange={(next) => {
        log(`sizes ${JSON.stringify(next)}`);
        if (!refuse) setSizes(next);
      }}
      opened={opened === undefined ? undefined : ownOpened === undefined ? opened : ownOpened}
      onOpenedChange={(id) => {
        log(`opened ${id}`);
        if (!refuse) setOpened(id);
      }}
      onLayout={(info) => {
        count(info);
        if (labelled) setLayouts(layouts + 1);
      }}
      onError={(error) => log(`${error.code} ${error.message}`)}
      labels={labelled ? { tile: `tile ${tone}`, moved: (name) => `${name} moved ${tone}` } : undefined}
      api={keepStage}
      style={{ width: 430 }}
    >
      {(id) => (
        <Card id={id} size={tiles[id] && { ...tiles[id] }} cut={cuts[id] && { ...cuts[id] }} tone={tone}>
          {id}
        </Card>
      )}
    </Wall>
  );
}

function Grower() {
  const [size, setSize] = useState<TileSize>({ w: 1, h: 1 });
  useLayoutEffect(() => {
    Object.assign(window, { grow: (next: TileSize) => flushSync(() => setSize(next)) });
  }, []);
  return <Tile id="grower" size={size} />;
}

function Plain() {
  const { ids } = useScene({ ids: ['a', 'b', 'c'] });
  return (
    <Wall
      cols={3}
      gap={10}
      editing
      onOrderChange={(order) => log(`order ${order.join()}`)}
      onSizesChange={(sizes) => log(`sizes ${JSON.stringify(sizes)}`)}
      onLayout={count}
      onError={(error) => log(`${error.code} ${error.tiles.join()}`)}
      style={{ width: 320 }}
    >
      {ids.map((id, i) => (
        <Tile key={i} id={id} size={{ w: i === 3 ? 2 : 1, h: 1 }} />
      ))}
      <Grower />
    </Wall>
  );
}

const gate =
  typeof window === 'undefined'
    ? null
    : new Promise<void>((done) => {
        page.release = done;
      });

function LateTile() {
  if (gate) use(gate);
  useEffect(() => log('late'), []);
  return (
    <Tile
      id="late"
      size={{ w: 2, h: 1, upTo: { 4: { w: 3, h: 1 } } }}
      cut={{ br: { w: 1, h: 1 } }}
      style={{ color: 'red' }}
    >
      late
    </Tile>
  );
}

function Late() {
  return (
    <Wall cols={4} gap={10} editing onLayout={count} style={{ width: 430 }}>
      <Tile id="first" size={{ w: 1, h: 1 }} />
      <Suspense fallback={null}>
        <LateTile />
      </Suspense>
    </Wall>
  );
}

function SlowTile() {
  if (gate) use(gate);
  return <Tile id="slow" />;
}

function Awaited() {
  const { more, slow, opened, gap } = useScene({
    more: false,
    slow: false,
    opened: 'mail' as string | null,
    gap: 10,
  });
  return (
    <Wall
      cols={4}
      gap={gap}
      opened={opened}
      onOpenedChange={(id) => log(`opened ${id}`)}
      onLayout={count}
      onError={(error) => log(error.code)}
      api={keepStage}
      style={{ width: 430 }}
    >
      <Tile id="first" />
      {more && <Tile id="mail" />}
      <Suspense fallback={null}>{slow && <SlowTile />}</Suspense>
    </Wall>
  );
}

function Described() {
  const { hint, error, name } = useScene<{ hint: string | null; error: string | null; name: boolean }>({
    hint: null,
    error: 'Bad',
    name: false,
  });
  return (
    <>
      <Field label="Hinted" hint={hint} error={error}>
        <Input data-test="hinted" />
      </Field>
      <Field label="Tipped" hint="Help" error={error}>
        <Tooltip text="tip" label={name}>
          <Input data-test="tipped" />
        </Tooltip>
      </Field>
    </>
  );
}

function Teller({ name }: { name: string }) {
  const { show } = useNotifications();
  return (
    <Button onClick={() => show({ title: name, duration: 0, onClose: (why) => log(`${name} ${why}`) })}>{name}</Button>
  );
}

function Shared() {
  const { one, two, max, label } = useScene({ one: true, two: true, max: 1, label: 'Second' });
  return (
    <>
      {one && (
        <Notifications max={max} label="First">
          <Teller name="one" />
        </Notifications>
      )}
      {two && (
        <Notifications label={label}>
          <Teller name="two" />
        </Notifications>
      )}
    </>
  );
}

function Greeter() {
  const { show } = useNotifications();
  const greet = (title: string) => show({ title, duration: 0, onClose: (why) => log(`${title} ${why}`) });
  useLayoutEffect(() => greet('layout').close, []);
  useEffect(() => greet('effect').close, []);
  return null;
}

function Early() {
  const { shown, label } = useScene({ shown: true, label: 'Early' });
  return shown ? (
    <Notifications label={label} duration={0}>
      <Greeter />
    </Notifications>
  ) : null;
}

const PressTile = () => (
  <Wall cols={2} style={{ width: 300 }}>
    <Tile id="add" label="Alarm" tone="b" aria-label="Add an alarm" onPress={() => log('press')}>
      +
    </Tile>
    <Tile id="still" aria-label="Quiet">
      text
    </Tile>
  </Wall>
);

const spaced = extendTheme(masonry, { name: 'masonry', wall: { gap: 33 } });
const THEMES: Record<string, ThemeDefinition> = { masonry, spaced, flaps };

function Themes() {
  const { first } = useScene({ first: 'masonry' });
  return (
    <>
      <Theme id="one" theme={THEMES[first]!} page>
        <Wall cols={2} onLayout={count} style={{ width: 300 }}>
          <Tile id="a" />
          <Tile id="b" />
        </Wall>
      </Theme>
      <Theme id="two" theme={masonry} mode="dark" />
      <Theme id="three" theme={flaps}>
        <Theme id="four" theme={masonry} />
      </Theme>
    </>
  );
}

const Trigger = ({ round, ...rest }: { round: number }) => (
  <button key={round} type="button" {...rest}>
    trigger
  </button>
);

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

function Shout() {
  const { show } = useNotifications();
  return (
    <Button onClick={() => show({ title: 'Saved', duration: 0, onClose: (why) => log(`note ${why}`) })}>notify</Button>
  );
}

function Parts() {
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
  const [closed, setClosed] = useState(0);
  const field = useRef<FieldApi>(null);
  const box = useRef<DialogApi>(null);
  useLayoutEffect(() => {
    Object.assign(window, { field, box });
  }, []);
  const isOpen = state.dialog && (state.keep || closed < state.round);
  return (
    <Notifications place={state.place} tone={state.tone}>
      <Shout />
      <Dialog
        open={isOpen}
        dismiss={state.dismiss}
        api={box}
        onClose={(value) => {
          log(`close ${value || 'none'}`);
          setClosed(state.round);
        }}
        title="Box"
      >
        <button type="button">inside</button>
      </Dialog>
      <Field label="Named" api={field} error={state.round > 1 ? 'Wrong' : null}>
        {state.control === 'input' && <Input key="a" data-test="one" />}
        {state.control === 'other' && <Input key="b" data-test="two" />}
      </Field>
      <Field label="Text">
        <Textarea id="text" max={state.max} count={state.count} defaultValue="seven!!" />
      </Field>
      <Field label="Level">
        <Slider id="level" defaultValue={20} format={state.format ? (n) => `${n} dB` : undefined} />
      </Field>
      <Tooltip text="tip" delay={0}>
        <Trigger round={state.round} />
      </Tooltip>
      <Progress
        id="done"
        label="Done"
        max={1}
        value={state.value}
        format={{ style: 'percent', minimumFractionDigits: 1 }}
        locale={state.locale}
        waiting={state.waiting}
      />
      <Ring label="Ring" value={3} max={4} format={(value, max) => `${value} of ${max}`} />
      <Progress label="Unknown language" value={5} />
      <Bars
        label="Days"
        look={state.look}
        data={[
          { label: 'Mon', value: 1, day: 'mo' },
          { label: 'Tue', value: 2, day: 'tu' },
        ]}
        onSelect={state.select ? ({ day }) => log(`day ${day}`) : undefined}
      />
      <Tabs
        label="Tabs"
        manual={state.manual}
        items={[
          { id: 'x', label: 'x', content: 'x content' },
          { id: 'y', label: 'y', content: 'y content' },
        ]}
        onSelectedChange={(id) => log(`tab ${id}`)}
      />
      <Button as={Link} href="#there" look="hot">
        linked
      </Button>
      <List>
        <ListRow as={Link} href="#row" className="mine" current>
          row link
        </ListRow>
        <ListRow onClick={() => log('row')} disabled id="off">
          row off
        </ListRow>
        <ListRow id="plain">row plain</ListRow>
      </List>
    </Notifications>
  );
}

const Link = ({ href, children, ...rest }: { href: string; children?: ReactNode; className?: string }) => (
  <a data-router="" href={href} {...rest}>
    {children}
  </a>
);

const Doubled = () => (
  <Field label="Two">
    <Input />
    <Input />
  </Field>
);

export const SCENES: Record<string, ReactElement> = {
  board: <Board />,
  sized: <Board start={{ sizes: { mail: { w: 1, h: 2 } }, opened: null }} />,
  plain: <Plain />,
  late: <Late />,
  awaited: <Awaited />,
  described: <Described />,
  shared: <Shared />,
  early: <Early />,
  press: <PressTile />,
  themes: <Themes />,
  parts: <Parts />,
  doubled: <Doubled />,
};

export const Scene = ({ name, strict }: { name: string; strict: boolean }) =>
  strict ? <StrictMode>{SCENES[name]}</StrictMode> : SCENES[name];

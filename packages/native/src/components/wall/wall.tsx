import {
  Children,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ComponentRef, ReactElement, ReactNode, Ref, RefObject } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import type { HostInstance, ViewProps, ViewStyle } from 'react-native';
import { useLatest } from '../controls/value';
import { ScrollerContext } from '../layout/scroller';
import type { ScrollLock } from '../layout/scroller';
import { useSay } from '../text/say';
import { Text } from '../text/text';
import { useTheme } from '../theme/theme';
import { LEFT, onWeb, webOnly } from '../web';
import { elementOf, holdTouches, moveTo, offsetOf, onEscape } from './host';
import { splitWall } from './settings';
import type { WallSettings } from './settings';
import { createStage } from './stage';
import type { Stage, WallApi, WallState } from './stage';
import { EntryContext, StageContext } from './tile';

interface WallBaseProps<Id extends string> extends Omit<ViewProps, 'children' | 'onLayout'>, WallState<Id> {
  ref?: Ref<HostInstance> | undefined;
  api?: Ref<WallApi<Id>> | undefined;
  scroller?: RefObject<ScrollLock | null> | undefined;
}

export type WallProps<Id extends string = string> = WallBaseProps<Id> &
  WallSettings &
  ({ order: readonly Id[]; children: (id: Id) => ReactNode } | { order?: undefined; children?: ReactNode });

interface Entry {
  key: string;
  node: ReactNode;
}

const FORCED_RING = 1.5;
const GRIP = 36;
const DOT = 16;
const SLOP = 4;
const HIDDEN = { position: 'absolute', width: 1, height: 1, margin: -1, overflow: 'hidden', opacity: 0 } as const;

const entriesOf = (order: readonly string[] | undefined, children: unknown): Entry[] =>
  typeof children === 'function'
    ? (order ?? []).map((id) => ({ key: id, node: (children as (id: string) => ReactNode)(id) }))
    : Children.toArray(children as ReactNode).map((node, i) => ({
        key: isValidElement(node) && node.key !== null ? node.key : String(i),
        node,
      }));

function sortEntries(entries: readonly Entry[], order: readonly string[]): readonly Entry[] {
  const places = new Map(order.map((key, i) => [key, i]));
  let last = -1;
  const ranked = entries.map((entry) => {
    last = places.get(entry.key) ?? last;
    return { entry, rank: last };
  });
  return ranked.sort((a, b) => a.rank - b.rank).map(({ entry }) => entry);
}

function Grip({ stage }: { stage: Stage }) {
  const { page } = useTheme();
  const host = useRef<HostInstance>(null);
  const handlers = useMemo(() => stage.input.handlers(null), [stage]);
  useLayoutEffect(() => {
    stage.grip(({ x, y, w, h }) => moveTo(host.current, x + w - GRIP / 2, y + h - GRIP / 2));
    return () => stage.grip(null);
  });
  const dot: ViewStyle = { width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: page.pick };
  return (
    <View
      {...handlers}
      ref={host}
      aria-hidden
      testID="tile-grip"
      hitSlop={SLOP}
      style={[
        { position: 'absolute', top: 0, [LEFT]: 0, zIndex: 7, width: GRIP, height: GRIP },
        { alignItems: 'center', justifyContent: 'center' },
        webOnly({ cursor: 'nwse-resize', touchAction: 'none' }),
      ]}
    >
      <View style={dot} />
    </View>
  );
}

function Announcer({ stage }: { stage: Stage }) {
  const [say, region] = useSay();
  useEffect(() => {
    stage.hear(say);
    return () => stage.hear(null);
  });
  return region;
}

function Board({ stage, entries, wide }: { stage: Stage; entries: readonly Entry[]; wide: boolean }) {
  const { width, height, entries: order, selected } = useSyncExternalStore(stage.subscribe, stage.view, stage.view);
  const sorted = useMemo(() => sortEntries(entries, order), [entries, order]);
  return (
    <View style={[{ height }, wide && { width }]}>
      {sorted.map(({ key, node }) => (
        <EntryContext key={key} value={key}>
          {node}
        </EntryContext>
      ))}
      {selected !== null && <Grip key="grip" stage={stage} />}
    </View>
  );
}

export function Wall<Id extends string = string>(props: WallProps<Id>): ReactElement {
  const {
    order,
    children,
    editing = false,
    opened,
    onOpenedChange,
    onOrderChange,
    sizes,
    onSizesChange,
    onLayout,
    onRest,
    onError,
    api,
    scroller,
    ...others
  } = props as unknown as WallBaseProps<string> & WallSettings & { order?: readonly string[]; children?: unknown };
  const [own, rest] = splitWall(others);
  const { wall: theme, reducedMotion, forcedColors } = useTheme();
  const settings = forcedColors ? { ...own, ring: Math.max(FORCED_RING, own.ring ?? theme.ring) } : own;
  const [turn, recheck] = useReducer((n: number) => n + 1, 0);
  const room = useRef<HostInstance>(null);
  const rail = useRef<ComponentRef<typeof ScrollView>>(null);
  const around = useContext(ScrollerContext);
  const latest = useLatest({
    settings,
    theme,
    calm: reducedMotion,
    editing,
    order,
    opened,
    sizes,
    onOpenedChange,
    onOrderChange,
    onSizesChange,
    onLayout,
    onRest,
    onError,
    locks: () => [scroller?.current, around?.current, rail.current as ScrollLock | null],
  });
  const [stage] = useState(() => createStage(() => latest.current, recheck));
  const entries = entriesOf(order, children);
  const hint = useId();
  const shared = useMemo(() => ({ stage, hint }), [stage, hint]);

  useLayoutEffect(() => {
    stage.mount(
      () => room.current,
      () => offsetOf(room.current),
    );
    return () => stage.destroy();
  }, [stage]);
  useLayoutEffect(() =>
    stage.sync(
      turn,
      entries.map(({ key }) => key),
      elementOf(room.current)?.offsetWidth ?? 0,
    ),
  );
  useImperativeHandle(api, () => stage.api, [stage]);
  useEffect(() => holdTouches(room.current, () => stage.input.held), [stage]);
  const isOpened = useSyncExternalStore(
    stage.subscribe,
    () => stage.api.opened !== null,
    () => false,
  );
  useEffect(() => {
    if (!isOpened) return;
    if (onWeb) return onEscape(room.current, stage.collapse);
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      stage.collapse();
      return true;
    });
    return () => back.remove();
  }, [stage, isOpened]);

  const board = <Board stage={stage} entries={entries} wide={own.layout === 'rail'} />;
  return (
    <StageContext value={shared}>
      <View onAccessibilityEscape={isOpened ? stage.collapse : undefined} {...rest}>
        <View ref={room} onLayout={(event) => stage.measure(event.nativeEvent.layout.width)}>
          {own.layout === 'rail' ? (
            <ScrollView ref={rail} horizontal>
              {board}
            </ScrollView>
          ) : (
            board
          )}
        </View>
        {editing && onWeb && (
          <View id={hint} style={HIDDEN}>
            <Text>{stage.labels().hint}</Text>
          </View>
        )}
        <Announcer stage={stage} />
      </View>
    </StageContext>
  );
}

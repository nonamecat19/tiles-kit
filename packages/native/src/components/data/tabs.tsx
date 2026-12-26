import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, Easing, ScrollView, View } from 'react-native';
import type { HostInstance, ViewProps, ViewStyle } from 'react-native';
import { HEIGHTS, controlRadius } from '../controls/button';
import { Pressable } from '../controls/pressable';
import { InRow } from '../layout/axis';
import { useBackward } from '../pickers/roving';
import { Paint, flat } from '../surface/paint';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { Scope, useTheme } from '../theme/theme';
import { isRtl, onWeb, webOnly } from '../web';

export interface TabItem<Id extends string = string> {
  id: Id;
  label: ReactNode;
  content?: ReactNode;
  disabled?: boolean | undefined;
}

export interface TabsProps<Id extends string = string> extends Omit<ViewProps, 'children'> {
  items: readonly TabItem<Id>[];
  label: string;
  selected?: NoInfer<Id> | undefined;
  defaultSelected?: NoInfer<Id> | undefined;
  onSelectedChange?: ((id: Id) => void) | undefined;
  manual?: boolean | undefined;
  vertical?: boolean | undefined;
  look?: 'line' | undefined;
  scale?: Scale | undefined;
}

const PAD = 4;
const FULL = { top: 0, bottom: 0, start: 0, end: 0 } as const;

interface KeyEvent {
  key: string;
  currentTarget: unknown;
  preventDefault: () => void;
}

interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface MarkerProps {
  from: Place | undefined;
  to: Place | undefined;
  style: ViewStyle;
  children?: ReactNode;
}

function Marker({ from, to, style, children }: MarkerProps) {
  const { reducedMotion } = useTheme();
  const [move] = useState(() => (from && to && !reducedMotion ? { from, to } : null));
  const [value] = useState(() => new Animated.Value(move ? 0 : 1));
  useLayoutEffect(() => {
    if (!move) return;
    const run = Animated.timing(value, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: !onWeb,
    });
    run.start();
    return () => run.stop();
  }, [move, value]);
  const back = (start: number, end: number) => value.interpolate({ inputRange: [0, 1], outputRange: [start, end] });
  const transform = move
    ? [
        { translateX: back(move.from.x + move.from.width / 2 - move.to.x - move.to.width / 2, 0) },
        { translateY: back(move.from.y + move.from.height / 2 - move.to.y - move.to.height / 2, 0) },
        { scaleX: back(move.from.width / Math.max(1, move.to.width), 1) },
        { scaleY: back(move.from.height / Math.max(1, move.to.height), 1) },
      ]
    : [];
  return (
    <Animated.View style={[{ position: 'absolute', pointerEvents: 'none' }, style, { transform }]}>
      {children}
    </Animated.View>
  );
}

export function Tabs<Id extends string = string>({
  items,
  label,
  selected,
  defaultSelected,
  onSelectedChange,
  manual = false,
  vertical = false,
  look,
  scale = 'm',
  style,
  ...rest
}: TabsProps<Id>): ReactElement {
  const uid = useId();
  const { ink, skin, inner, size, forcedColors } = useTheme();
  const [own, setOwn] = useState<Id | undefined>(defaultSelected);
  const open = items.filter((item) => !item.disabled);
  const wanted = selected ?? own;
  const now = items.find((item) => item.id === wanted)?.id ?? open[0]?.id;
  const [seen, setSeen] = useState<readonly Id[]>([]);
  if (now !== undefined && !seen.includes(now)) setSeen([...seen, now]);
  const tabs = useRef(new Map<Id, HostInstance>());
  const places = useRef(new Map<Id, Place>());
  const strip = useRef<{ scrollTo(to: { x: number; animated: boolean }): void } | null>(null);
  const side = useRef<HostInstance>(null);
  const backward = useBackward(side);
  const { reducedMotion } = useTheme();
  const height = HEIGHTS[scale];
  const font = size * SCALES[scale];
  const line = look === 'line';
  const radius = line ? 0 : controlRadius(skin, inner);
  const [before, setBefore] = useState<{ now: Id | undefined; last: Id | undefined }>({ now, last: undefined });
  if (before.now !== now) setBefore({ now, last: before.now });
  const tabRadius = Math.max(0, radius - PAD);

  useEffect(() => {
    const x = now === undefined ? undefined : places.current.get(now)?.x;
    if (!onWeb && x !== undefined) strip.current?.scrollTo({ x: Math.max(0, x - height), animated: !reducedMotion });
  }, [now, height, reducedMotion]);

  const choose = (id: Id) => {
    if (id === now) return;
    setOwn(id);
    onSelectedChange?.(id);
  };
  const move = (from: Id, event: KeyEvent) => {
    const step = isRtl(event.currentTarget) ? -1 : 1;
    const at = open.findIndex((item) => item.id === from);
    const targets: Record<string, number> = {
      ...(vertical ? { ArrowDown: at + 1, ArrowUp: at - 1 } : { ArrowRight: at + step, ArrowLeft: at - step }),
      Home: 0,
      End: open.length - 1,
    };
    const to = targets[event.key];
    if (to === undefined || !open.length) return;
    event.preventDefault();
    const { id } = open[(to + open.length) % open.length]!;
    tabs.current.get(id)?.focus();
    if (!manual) choose(id);
  };

  const glide = {
    from: before.last === undefined ? undefined : places.current.get(before.last),
    to: now === undefined ? undefined : places.current.get(now),
  };
  const edge: ViewStyle = vertical
    ? { top: 0, bottom: 0, start: 0, borderStartWidth: 4, borderStyle: 'solid', borderColor: ink }
    : { bottom: 0, start: 0, end: 0, borderBottomWidth: 4, borderStyle: 'solid', borderColor: ink };
  const track: ViewStyle = vertical
    ? { position: 'absolute', top: 0, bottom: 0, start: 0, borderStartWidth: 1, borderColor: ink }
    : { position: 'absolute', bottom: 0, start: 0, end: 0, borderBottomWidth: 1, borderColor: ink };
  const tabRow = items.map((item) => {
    const on = item.id === now;
    const color = on && !line ? skin.button.on : ink;
    return (
      <Pressable
        key={item.id}
        ref={(node: HostInstance | null) => {
          if (node) tabs.current.set(item.id, node);
          else tabs.current.delete(item.id);
        }}
        role="tab"
        aria-selected={on}
        disabled={item.disabled}
        ink={color}
        sink={0}
        radius={tabRadius}
        onPress={() => choose(item.id)}
        onLayout={(event) => places.current.set(item.id, event.nativeEvent.layout)}
        {...webOnly({
          id: `${uid}-${item.id}-tab`,
          'aria-controls': item.content === undefined ? undefined : `${uid}-${item.id}`,
          tabIndex: on ? 0 : -1,
          onKeyDown: (event: KeyEvent) => move(item.id, event),
        })}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: vertical ? 'flex-start' : 'center',
          gap: font * 0.5,
          minWidth: height,
          minHeight: height,
          paddingVertical: font * 0.4,
          paddingHorizontal: height * 0.36,
        }}
      >
        {on && !line && (
          <Marker {...glide} style={vertical ? { ...FULL, start: PAD, end: PAD } : { ...FULL, top: PAD, bottom: PAD }}>
            <Paint body={flat(ink)} radius={tabRadius} />
          </Marker>
        )}
        {on && (line || forcedColors) && <Marker {...glide} style={edge} />}
        <Scope ink={color} size={font}>
          <InRow value={true}>
            <Words align={vertical ? 'start' : undefined} style={{ lineHeight: font * 1.2 }}>
              {item.label}
            </Words>
          </InRow>
        </Scope>
      </Pressable>
    );
  });
  const list = (
    <View
      role="tablist"
      aria-label={label}
      {...webOnly({ 'aria-orientation': vertical ? 'vertical' : undefined })}
      style={{ flexDirection: vertical ? 'column' : 'row' }}
    >
      {tabRow}
    </View>
  );
  const panels = items.map((item) =>
    item.content === undefined || (item.id !== now && !seen.includes(item.id)) ? null : (
      <View
        key={item.id}
        role="tabpanel"
        {...webOnly({ id: `${uid}-${item.id}`, 'aria-labelledby': `${uid}-${item.id}-tab` })}
        style={[{ minWidth: 0 }, item.id !== now && { display: 'none' }]}
      >
        <Words>{item.content}</Words>
      </View>
    ),
  );
  const back = line ? <View style={track} /> : <Paint body={skin.tint} radius={radius} />;
  if (vertical)
    return (
      <View {...rest} style={[{ minWidth: 0, flexDirection: 'row', alignItems: 'flex-start', gap: 20 }, style]}>
        <View
          {...webOnly({ dir: backward ? 'rtl' : 'ltr' })}
          style={{ flexShrink: 1, maxWidth: '45%', paddingVertical: line ? 0 : PAD }}
        >
          {back}
          {list}
        </View>
        <View ref={side} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }}>
          {panels}
        </View>
      </View>
    );
  return (
    <View {...rest} style={[{ minWidth: 0, gap: 16 }, style]}>
      <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
        {back}
        <ScrollView
          ref={strip as never}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ paddingHorizontal: line ? 0 : PAD }}
        >
          {list}
        </ScrollView>
      </View>
      {panels}
    </View>
  );
}

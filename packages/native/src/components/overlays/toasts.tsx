import { createContext, useContext, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactElement } from 'react';
import { AccessibilityInfo, Animated, AppState, Text as Plain, View, useWindowDimensions } from 'react-native';
import type { HostInstance, ViewStyle } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { Button } from '../controls/button';
import { Glyph } from '../controls/glyph';
import { Mark } from '../display/signs';
import { InRow } from '../layout/axis';
import { Paint } from '../surface/paint';
import { Text } from '../text/text';
import { Scope, innerRadius, useTheme } from '../theme/theme';
import { focusedNode, nodeOf, onWeb, through, webOnly } from '../web';
import type { PageNode } from '../web';
import type { Insets } from './overlay';
import { wordOf } from './store';
import type { Item, NotificationPlace, Store } from './store';

export interface ToastLook {
  place: NotificationPlace;
  tone: Tone;
  label: string;
  closeLabel: string;
  insets: Insets;
}

export const ToastContext = createContext<{ store: Store; look: ToastLook } | null>(null);

const PAD = 10;
const ROW = 36;
const EDGE = 16;
const HIDDEN = webOnly({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
}) as ViewStyle;

interface ToastProps {
  item: Item;
  held: boolean;
  store: Store;
  look: ToastLook;
  onLeave: (host: HostInstance | null) => void;
}

function Toast({ item, held, store, look, onLeave }: ToastProps) {
  const { message, version } = item;
  const { title, text, kind, actions = [], tone = look.tone } = message;
  const id = useId();
  const { skin, wall, type, reducedMotion } = useTheme(tone);
  const host = useRef<HostInstance>(null);
  const [shown] = useState(() => new Animated.Value(item.fresh && !reducedMotion ? 0 : 1));
  const radius = Math.min(28, wall.r);
  const { size } = type;
  const remove = (reason: 'action' | 'close' | 'timeout') => {
    onLeave(host.current);
    store.remove(item, reason);
  };
  const leave = useRef(remove);
  useEffect(() => {
    leave.current = remove;
  });
  useEffect(() => {
    item.fresh = false;
    const move = Animated.timing(shown, { toValue: 1, duration: 180, useNativeDriver: !onWeb });
    move.start();
    return () => {
      move.stop();
      shown.setValue(1);
    };
  }, [item, shown]);
  useEffect(() => {
    if (held || item.left === Infinity) return;
    const start = Date.now();
    const timer = setTimeout(() => leave.current('timeout'), item.left);
    return () => {
      clearTimeout(timer);
      item.left = Math.max(0, item.left - (Date.now() - start));
    };
  }, [held, item, version]);
  useEffect(() => {
    const before = store.onFocus;
    const focus = (wanted: Item) => {
      if (wanted !== item) return before(wanted);
      const node = nodeOf(host.current);
      if (node) node.focus({ preventScroll: true });
      else if (host.current) AccessibilityInfo.sendAccessibilityEvent(host.current, 'focus');
    };
    store.onFocus = focus;
    return () => {
      if (store.onFocus === focus) store.onFocus = before;
    };
  }, [item, store]);
  const from = look.place.startsWith('top') ? -24 : 24;
  return (
    <Animated.View
      ref={host}
      role="group"
      {...webOnly({
        tabIndex: -1,
        'aria-labelledby': `${id}-title`,
        'aria-describedby': text ? `${id}-text` : undefined,
        onKeyUp: (event: { key: string; stopPropagation: () => void }) => {
          if (event.key !== 'Escape') return;
          event.stopPropagation();
          remove('close');
        },
      })}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        minWidth: 0,
        paddingVertical: PAD,
        paddingStart: 16,
        paddingEnd: PAD,
        opacity: shown,
        transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }],
      }}
    >
      <Paint body={skin.body} rim={skin.rim} shadow={skin.shadow} radius={radius} ink={skin.ink} />
      <Scope tone={tone} ink={skin.ink} size={size} inner={innerRadius(radius, PAD)}>
        {kind && (
          <View style={{ height: ROW, justifyContent: 'center' }}>
            <Mark kind={kind} size={size * 1.35} label={wordOf(store.options.words, kind)} />
          </View>
        )}
        <InRow value={false}>
          <View
            style={{
              flexGrow: 1,
              flexShrink: 1,
              flexBasis: 0,
              minWidth: 0,
              gap: size * 0.2,
              paddingVertical: Math.max(0, (ROW - size * 1.35) / 2),
            }}
          >
            <Text {...webOnly({ id: `${id}-title` })} weight={700}>
              {title}
            </Text>
            {text !== undefined && text !== '' && (
              <Text {...webOnly({ id: `${id}-text` })} muted>
                {text}
              </Text>
            )}
            {actions.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {actions.map((action, i) => (
                  <Button
                    key={i}
                    look="line"
                    scale="s"
                    onPress={() => {
                      action.onPress?.();
                      remove('action');
                    }}
                  >
                    {action.text}
                  </Button>
                ))}
              </View>
            )}
          </View>
        </InRow>
        <Button look="plain" scale="s" icon aria-label={look.closeLabel} onPress={() => remove('close')}>
          <Glyph name="clear" />
        </Button>
      </Scope>
    </Animated.View>
  );
}

interface Line {
  id: number;
  text: string;
  urgent: boolean;
}

function LiveLines({ store }: { store: Store }) {
  const [lines, setLines] = useState<readonly Line[]>([]);
  useEffect(() => {
    let count = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (run: () => void, time: number) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        run();
      }, time);
      timers.add(timer);
    };
    const before = store.onSay;
    const say = (text: string, urgent: boolean) => {
      if (!onWeb) {
        AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: !urgent });
        return;
      }
      const line = { id: ++count, text, urgent };
      later(() => {
        setLines((now) => [...now, line]);
        later(() => setLines((now) => now.filter((one) => one !== line)), 3000);
      }, 100);
    };
    store.onSay = say;
    return () => {
      if (store.onSay === say) store.onSay = before;
      for (const timer of timers) clearTimeout(timer);
    };
  }, [store]);
  if (!onWeb) return null;
  return [false, true].map((urgent) => (
    <View key={String(urgent)} role={urgent ? 'alert' : 'status'} aria-atomic={false} style={HIDDEN}>
      {lines
        .filter((line) => line.urgent === urgent)
        .map((line) => (
          <Plain key={line.id}>{line.text}</Plain>
        ))}
    </View>
  ));
}

function useAway(): boolean {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => setAway(state === 'background'));
    return () => listener.remove();
  }, []);
  return away;
}

function Region({ store, look }: { store: Store; look: ToastLook }) {
  const { shown } = useSyncExternalStore(store.listen, store.read, store.read);
  const window = useWindowDimensions();
  const away = useAway();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const back = useRef<PageNode | null>(null);
  const region = useRef<HostInstance>(null);
  const { place, insets, label } = look;
  const pad = (side: keyof Insets) => EDGE + (insets[side] ?? 0);
  const width = Math.min(420, window.width);
  const middle = !place.includes('-');
  const events = webOnly({
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocus: (event: { relatedTarget: PageNode | null }) => {
      const from = event.relatedTarget;
      if (from && !nodeOf(region.current)?.contains(from)) back.current = from;
      setFocused(true);
    },
    onBlur: () => setFocused(false),
  });
  useEffect(() => {
    if (!shown.length) store.fill(0);
  }, [store, shown.length]);
  const onLeave = (host: HostInstance | null) => {
    const active = focusedNode();
    if (!active || !nodeOf(host)?.contains(active)) return;
    setFocused(false);
    if (back.current?.isConnected) back.current.focus({ preventScroll: true });
  };
  return (
    <View
      style={[
        { position: 'absolute', start: 0, end: 0, zIndex: 1000 },
        through,
        webOnly({ position: 'fixed' }),
        place.startsWith('top') ? { top: 0, paddingTop: pad('top') } : { bottom: 0, paddingBottom: pad('bottom') },
        { paddingStart: pad('start'), paddingEnd: pad('end') },
        { alignItems: middle ? 'center' : place.endsWith('start') ? 'flex-start' : 'flex-end' },
      ]}
    >
      <LiveLines store={store} />
      {shown.length > 0 && (
        <View
          ref={region}
          role="region"
          aria-label={label}
          {...events}
          onLayout={(event) => store.fill(event.nativeEvent.layout.height / Math.max(1, window.height))}
          style={[{ width: width - pad('start') - pad('end'), gap: 12 }, through]}
        >
          {shown.map((item) => (
            <Toast key={item.id} held={away || hovered || focused} {...{ item, store, look, onLeave }} />
          ))}
        </View>
      )}
    </View>
  );
}

export function ToastHost(): ReactElement | null {
  const toasts = useContext(ToastContext);
  return toasts && <Host {...toasts} />;
}

function Host({ store, look }: { store: Store; look: ToastLook }) {
  const id = useId();
  useEffect(() => store.enter(id), [store, id]);
  const { hosts } = useSyncExternalStore(store.listen, store.read, store.read);
  return hosts.at(-1) === id ? <Region {...{ store, look }} /> : null;
}

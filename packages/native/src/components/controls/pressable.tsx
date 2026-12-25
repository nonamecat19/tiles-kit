import { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Animated, Platform, Pressable as Base, StyleSheet, View } from 'react-native';
import type {
  BlurEvent,
  FocusEvent,
  GestureResponderEvent,
  HostInstance,
  LayoutChangeEvent,
  MouseEvent,
  PressableProps as BaseProps,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { cornerStyle } from '../surface/paint';
import type { Radius } from '../surface/paint';
import { rememberPress } from '../overlays/source';
import { useMedia } from '../theme/preferences';
import { useTheme } from '../theme/theme';
import { onWeb, webOnly } from '../web';

export const TARGET = 44;

export interface PressState {
  pressed: boolean;
  hovered: boolean;
  focused: boolean;
}

export interface PressableProps extends Omit<BaseProps, 'style' | 'children' | 'ref'> {
  ref?: Ref<HostInstance> | undefined;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode | ((state: PressState) => ReactNode);
  radius?: Radius | undefined;
  ink?: string | undefined;
  busy?: boolean | undefined;
  pressed?: boolean | undefined;
  current?: boolean | 'page' | 'step' | 'date' | undefined;
  sink?: number | undefined;
  layer?: boolean | string | undefined;
  ring?: number | false | undefined;
}

const AnimatedBase = Animated.createAnimatedComponent(Base);
const OWN_SPACE = new Set(['button', 'togglebutton', undefined]);
const LINKS = new Set(['link', 'none', 'presentation']);
const UNNAMED_ON_IOS = new Set(['combobox', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'tab']);

export const isKeyboardFocus = (event: FocusEvent): boolean => {
  const target = event.target as unknown as { matches?: (selector: string) => boolean };
  return !onWeb || (target.matches?.(':focus-visible') ?? true);
};

function useSink(down: boolean, distance: number) {
  const { skin, reducedMotion } = useTheme();
  const [value] = useState(() => new Animated.Value(0));
  const duration = reducedMotion ? 0 : skin.press.seconds * 1000;
  useEffect(() => {
    const to = down ? distance : 0;
    if (!duration) {
      value.setValue(to);
      return;
    }
    const move = Animated.timing(value, { toValue: to, duration, useNativeDriver: !onWeb });
    move.start();
    return () => move.stop();
  }, [down, distance, duration, value]);
  return value;
}

function slopOf({ w, h }: { w: number; h: number }) {
  const side = (length: number) => (length > 0 ? Math.max(0, Math.ceil((TARGET - length) / 2)) : 0);
  const [x, y] = [side(w), side(h)];
  return x || y ? { top: y, bottom: y, left: x, right: x } : null;
}

export function Pressable({
  ref,
  style,
  children,
  radius = 0,
  ink: own,
  busy,
  pressed,
  current,
  sink,
  layer = true,
  ring = -6,
  disabled,
  role = 'button',
  hitSlop,
  onPress,
  onLongPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  onFocus,
  onBlur,
  onLayout,
  ...rest
}: PressableProps): ReactElement {
  const { skin, wall, ink: around } = useTheme();
  const coarse = useMedia('any-pointer: coarse');
  const host = useRef<HostInstance>(null);
  useImperativeHandle(ref, () => host.current!, []);
  const [down, setDown] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [slop, setSlop] = useState<ReturnType<typeof slopOf>>(null);
  const ink = own ?? around;
  const inert = Boolean(disabled) || Boolean(busy);
  const travel = sink ?? Math.max(1, skin.press.tile, skin.press.content);
  const translateY = useSink(down && !inert, travel);
  const press = (event: GestureResponderEvent) => {
    rememberPress(host);
    onPress?.(event);
  };
  const state = useMemo(
    () => ({ pressed: down && !inert, hovered: hovered && !inert, focused }),
    [down, hovered, focused, inert],
  );
  const marked = pressed ?? (current === undefined ? undefined : Boolean(current));
  const spoken = rest.accessibilityRole ?? role;
  const states = onWeb
    ? webOnly({
        'aria-pressed': pressed,
        'aria-current': current || undefined,
        onKeyDown: (event: { key: string; repeat: boolean; preventDefault: () => void }) => {
          (rest as { onKeyDown?: (event: unknown) => void }).onKeyDown?.(event);
          if (event.key !== ' ' || OWN_SPACE.has(spoken) || LINKS.has(spoken) || inert) return;
          event.preventDefault();
          if (!event.repeat) press(event as unknown as GestureResponderEvent);
        },
      })
    : {
        accessibilityState: {
          ...rest.accessibilityState,
          ...(marked === undefined ? {} : { selected: marked }),
        },
      };
  return (
    <AnimatedBase
      ref={host}
      {...rest}
      {...states}
      role={Platform.OS === 'ios' && UNNAMED_ON_IOS.has(role) ? 'button' : role}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      aria-busy={busy || undefined}
      hitSlop={hitSlop ?? slop ?? undefined}
      onPress={inert || !onPress ? undefined : press}
      onLongPress={inert ? undefined : onLongPress}
      onPressIn={(event: GestureResponderEvent) => {
        setDown(true);
        if (!inert) onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        setDown(false);
        if (!inert) onPressOut?.(event);
      }}
      onHoverIn={(event: MouseEvent) => {
        setHovered(true);
        onHoverIn?.(event);
      }}
      onHoverOut={(event: MouseEvent) => {
        setHovered(false);
        onHoverOut?.(event);
      }}
      onFocus={(event: FocusEvent) => {
        setFocused(isKeyboardFocus(event));
        onFocus?.(event);
      }}
      onBlur={(event: BlurEvent) => {
        setFocused(false);
        onBlur?.(event);
      }}
      onLayout={(event: LayoutChangeEvent) => {
        const { width: w, height: h } = event.nativeEvent.layout;
        const next = slopOf({ w, h });
        setSlop((now) => (now?.top === next?.top && now?.left === next?.left ? now : next));
        onLayout?.(event);
      }}
      style={[
        cornerStyle(radius, wall.corner),
        style,
        disabled && { opacity: 0.45 },
        webOnly({ cursor: disabled ? 'not-allowed' : busy ? 'progress' : 'pointer' }),
        focused &&
          (ring === false
            ? { outlineWidth: 0 }
            : { outlineWidth: 3, outlineStyle: 'solid', outlineColor: ink, outlineOffset: ring }),
        { transform: [{ translateY }] },
      ]}
    >
      {typeof children === 'function' ? children(state) : children}
      {layer && (state.pressed || state.hovered) && (
        <View
          style={[
            StyleSheet.absoluteFill,
            cornerStyle(radius, wall.corner),
            {
              pointerEvents: 'none',
              backgroundColor: typeof layer === 'string' ? layer : ink,
              opacity: state.pressed ? 0.14 : 0.08,
            },
          ]}
        />
      )}
      {onWeb && coarse && slop && !inert && (
        <View
          style={{ position: 'absolute', top: -slop.top, bottom: -slop.bottom, left: -slop.left, right: -slop.right }}
        />
      )}
    </AnimatedBase>
  );
}

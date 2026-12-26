import { useEffect, useId, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { PanResponder, View } from 'react-native';
import type { AccessibilityActionEvent, FocusEvent, HostInstance, ViewProps, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useBackward } from '../pickers/roving';
import { Paint, cornerStyle, flat } from '../surface/paint';
import type { Scale } from '../text/type';
import { Text } from '../text/text';
import { fade } from '../theme/color';
import { useTheme } from '../theme/theme';
import type { ThemeState } from '../theme/theme';
import { isRtl, onWeb, webOnly } from '../web';
import { HEIGHTS } from './button';
import { useControl } from './field';
import type { ControlProps } from './field';
import { isKeyboardFocus } from './pressable';
import { snap, useLatest, useValue } from './value';
import type { Limits } from './value';

const FACTORS: Readonly<Record<Scale, number>> = { s: 0.8, m: 1, l: 1.27 };
const FULL: ViewStyle = { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' };
const SLACK = 3;
const HALO = 2;
const trueColor = webOnly({ forcedColorAdjust: 'none' });

interface Shape {
  height: number;
  line: number;
  radius: number;
  w: number;
  h: number;
  r: number;
  y: number;
  inside: number;
  pad: number;
}

function shapeOf({ skin, inner }: ThemeState, scale: Scale): Shape {
  const { track, thumb } = skin.controls;
  const k = FACTORS[scale];
  const inside = Math.max(0, -thumb.x) * k;
  const w = thumb.w * k;
  return {
    height: Math.max(HEIGHTS[scale], track.rangeHeight * k),
    line: track.height * k,
    radius: Math.min((track.r ?? inner) * k, (track.height * k) / 2),
    w,
    h: thumb.h * k,
    r: thumb.r * k,
    y: thumb.y * k,
    inside,
    pad: w / 2 + inside,
  };
}

const within = (share: number) => Math.min(1, Math.max(0, share));
const shareOf = (value: number, { min, max }: Limits) => (max > min ? within((value - min) / (max - min)) : 0);

function Ramp({ colors, pad }: { colors: readonly string[]; pad: number }) {
  const id = `tk${useId().replace(/\W/g, '')}`;
  const node = useRef<HostInstance>(null);
  const backward = useBackward(node);
  return (
    <View ref={node} style={[FULL, trueColor]}>
      <View style={{ width: pad, backgroundColor: colors[0] }} />
      <View style={{ flexGrow: 1, flexBasis: 0, transform: [{ scaleX: backward ? -1 : 1 }] }}>
        <Svg width="100%" height="100%" aria-hidden>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
              {colors.map((color, i) => (
                <Stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </View>
      <View style={{ width: pad, backgroundColor: colors.at(-1) }} />
    </View>
  );
}

interface TrackProps {
  shape: Shape;
  from: number | null;
  to: number;
  invalid: boolean;
  ramp?: readonly string[] | undefined;
}

function Track({ shape, from, to, invalid, ramp }: TrackProps) {
  const { skin, ink, wall, forcedColors } = useTheme();
  const { line, radius, inside, pad } = shape;
  const out = inside ? pad : 0;
  const low = from ?? 0;
  const cap = inside > 0 && <View style={{ width: 2, backgroundColor: ink }} />;
  const paint: ViewStyle = forcedColors
    ? { borderTopWidth: line, borderStyle: 'solid' }
    : { backgroundColor: skin.hot };
  return (
    <View style={{ height: line }}>
      <Paint body={skin.controls.track.fill} radius={radius} ink={ink} />
      <View style={[FULL, cornerStyle(radius, wall.corner), { overflow: 'hidden' }]}>
        {from !== null && <View style={{ flexBasis: pad - out, flexGrow: low, flexShrink: 0 }} />}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            flexBasis: from === null ? pad + out : 2 * out,
            flexGrow: Math.max(0, to - low),
            flexShrink: 0,
          }}
        >
          <View style={[FULL, paint]} />
          {from === null ? <View /> : cap}
          {cap}
        </View>
        <View style={{ flexBasis: pad - out, flexGrow: 1 - to, flexShrink: 0 }} />
        {ramp && <Ramp colors={ramp} pad={pad} />}
      </View>
      <Paint rim={flat(fade(ink, 0.85))} ring={invalid ? 4 : 1.5} radius={radius} ink={ink} />
    </View>
  );
}

function ThumbPlace({ shape, share, children }: { shape: Shape; share: number; children: ReactNode }) {
  return (
    <View style={[FULL, { alignItems: 'center' }]}>
      <View style={{ flexBasis: shape.inside, flexGrow: share, flexShrink: 0 }} />
      {children}
      <View style={{ flexBasis: shape.inside, flexGrow: 1 - share, flexShrink: 0 }} />
    </View>
  );
}

function ThumbPaint({ shape, onRamp = false }: { shape: Shape; onRamp?: boolean }) {
  const { skin, ink } = useTheme();
  if (onRamp && shape.inside > 0)
    return (
      <View
        style={[
          { position: 'absolute', top: -HALO, bottom: -HALO, left: -HALO, right: -HALO },
          { borderRadius: Math.min(shape.r, shape.w / 2, shape.h / 2) + HALO },
          { backgroundColor: ink, borderColor: skin.button.on, borderWidth: HALO, borderStyle: 'solid' },
          trueColor,
        ]}
      />
    );
  const { thumb } = skin.controls;
  return (
    <Paint
      body={thumb.fill}
      rim={shape.inside ? null : flat(ink)}
      ring={1.5}
      boxes={thumb.shadow}
      radius={Math.min(shape.r, shape.w / 2, shape.h / 2)}
      ink={ink}
      corner="round"
    />
  );
}

interface Drag {
  thumb: number | null;
  from: number;
  shift: number;
  before: readonly number[];
}

interface DragInput {
  values: readonly number[];
  limits: Limits;
  shape: Shape;
  disabled: boolean;
  put(thumb: number, value: number): void;
  grab?: (thumb: number) => void;
  restore(values: readonly number[]): void;
}

function useDrag(input: DragInput) {
  const node = useRef<HostInstance | null>(null);
  const width = useRef(0);
  const latest = useLatest(input);
  const [handlers] = useState(() => {
    let drag: Drag | null = null;
    let isLost = false;
    const room = () => Math.max(1, width.current - 2 * latest.current.shape.pad);
    const shares = () => latest.current.values.map((value) => shareOf(value, latest.current.limits));
    const place = (share: number) => {
      const { limits, put } = latest.current;
      put(drag!.thumb!, limits.min + within(share) * (limits.max - limits.min));
    };
    const grab = (thumb: number) => {
      drag!.thumb = thumb;
      latest.current.grab?.(thumb);
    };
    const free = () => !latest.current.disabled;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => {
        isLost = false;
        return free();
      },
      onMoveShouldSetPanResponder: () => !isLost && free(),
      onPanResponderGrant: ({ nativeEvent }) => {
        const { shape, values } = latest.current;
        const near = (nativeEvent.locationX - shape.pad) / room();
        const at = isRtl(node.current) ? 1 - near : near;
        const all = shares();
        const reach = Math.max(shape.w, 24) / 2 / room();
        const away = all.map((share) => Math.abs(share - at));
        drag = { thumb: null, from: at, shift: 0, before: values };
        if (away.length > 1 && away.every((one) => one <= reach)) return;
        const last = away.length - 1;
        const thumb = last && (away[0] === away[1] ? at > all[1]! : away[1]! < away[0]!) ? 1 : 0;
        if (away[thumb]! <= reach) drag.shift = all[thumb]! - at;
        grab(thumb);
        if (!drag.shift) place(at);
      },
      onPanResponderMove: (_, { dx }) => {
        if (!drag) return;
        const moved = (isRtl(node.current) ? -dx : dx) / room();
        if (drag.thumb === null) {
          if (Math.abs(dx) < SLACK) return;
          const thumb = moved > 0 ? 1 : 0;
          drag.shift = shares()[thumb]! - drag.from;
          grab(thumb);
        }
        place(drag.from + drag.shift + moved);
      },
      onPanResponderTerminationRequest: (_, { dx, dy }) => Math.abs(dy) > Math.abs(dx),
      onPanResponderTerminate: () => {
        if (drag) latest.current.restore(drag.before);
        drag = null;
        isLost = true;
      },
      onPanResponderRelease: () => {
        if (drag?.thumb === null) latest.current.grab?.(1);
        drag = null;
      },
    }).panHandlers;
  });
  return { node, handlers, measure: (next: number) => (width.current = next) };
}

const KEYS: Readonly<Record<string, readonly [by: number, far: boolean, flips: boolean]>> = {
  ArrowRight: [1, false, true],
  ArrowLeft: [-1, false, true],
  ArrowUp: [1, false, false],
  ArrowDown: [-1, false, false],
  PageUp: [1, true, false],
  PageDown: [-1, true, false],
};

interface AdjustInput {
  value: number;
  limits: Limits;
  text: string;
  formatted: boolean;
  disabled: boolean;
  put(value: number): void;
  onFocus?: ViewProps['onFocus'] | undefined;
  onBlur?: ViewProps['onBlur'] | undefined;
}

function useAdjust({ value, limits, text, formatted, disabled, put, onFocus, onBlur }: AdjustInput) {
  const [focused, setFocused] = useState(false);
  const { min, max, step } = limits;
  const fine = step === 'any' ? (max - min) / 100 : step;
  const nudge = (by: number, far = false) => put(value + by * (far ? Math.max(fine, (max - min) / 10) : fine));
  const shared = {
    ...(onWeb ? { role: 'slider' as const } : { accessibilityRole: 'adjustable' as const }),
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': value,
    'aria-valuetext': formatted || !onWeb ? text : undefined,
    'aria-disabled': disabled || undefined,
    onFocus: (event: FocusEvent) => {
      setFocused(isKeyboardFocus(event));
      onFocus?.(event);
    },
    onBlur: (event: Parameters<NonNullable<ViewProps['onBlur']>>[0]) => {
      setFocused(false);
      onBlur?.(event);
    },
  };
  const spoken = onWeb
    ? {
        ...shared,
        ...webOnly({
          tabIndex: disabled ? -1 : 0,
          'aria-orientation': 'horizontal',
          onKeyDown: (event: { key: string; currentTarget: unknown; preventDefault(): void }) => {
            if (disabled) return;
            const { key } = event;
            const move = KEYS[key];
            if (move) nudge(move[2] && isRtl(event.currentTarget) ? -move[0] : move[0], move[1]);
            else if (key === 'Home') put(min);
            else if (key === 'End') put(max);
            else return;
            event.preventDefault();
          },
        }),
      }
    : {
        ...shared,
        accessible: true,
        accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
        onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
          if (!disabled) nudge(nativeEvent.actionName === 'increment' ? 1 : -1);
        },
      };
  return { focused, spoken };
}

const onlyWeb = webOnly({ touchAction: 'pan-y', userSelect: 'none', outlineWidth: 0 });
const cursorOf = (disabled: boolean) => webOnly({ cursor: disabled ? 'not-allowed' : 'pointer' });
const slopOf = (height: number) => (height < 44 ? { hitSlop: { top: 4, bottom: 4, left: 0, right: 0 } } : {});

interface Common extends Omit<ViewProps, keyof ControlProps | 'children' | 'ref'>, Omit<ControlProps, 'required'> {
  min?: number | undefined;
  max?: number | undefined;
  step?: number | 'any' | undefined;
  scale?: Scale | undefined;
  disabled?: boolean | undefined;
  format?: ((value: number) => string) | undefined;
}

export interface SliderProps extends Common {
  value?: number | undefined;
  defaultValue?: number | undefined;
  onValueChange?: ((value: number) => void) | undefined;
  marks?: readonly { value: number; label?: string | undefined }[] | undefined;
  ramp?: readonly string[] | undefined;
}

const MARK = 80;

function Marks({ marks, limits, pad }: { marks: NonNullable<SliderProps['marks']>; limits: Limits; pad: number }) {
  const { ink } = useTheme();
  const sorted = [...marks].sort((a, b) => a.value - b.value);
  const shares = sorted.map(({ value }) => shareOf(value, limits));
  return (
    <View aria-hidden style={{ flexDirection: 'row', paddingHorizontal: pad, pointerEvents: 'none' }}>
      {sorted.map(({ value, label }, i) => [
        <View key={`${value} gap`} style={{ flexBasis: 0, flexGrow: shares[i]! - (shares[i - 1] ?? 0) }} />,
        <View
          key={value}
          style={{ width: MARK, marginHorizontal: -MARK / 2, alignItems: 'center', gap: 4, flexShrink: 0 }}
        >
          <View style={{ height: 8, borderStartWidth: 2, borderColor: ink, borderStyle: 'solid' }} />
          {label !== undefined && (
            <Text scale="s" align="center">
              {label}
            </Text>
          )}
        </View>,
      ])}
      <View style={{ flexBasis: 0, flexGrow: 1 - (shares.at(-1) ?? 0) }} />
    </View>
  );
}

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  defaultValue,
  onValueChange,
  scale = 'm',
  disabled = false,
  format,
  marks,
  ramp,
  style,
  onLayout,
  onFocus,
  onBlur,
  ...rest
}: SliderProps): ReactElement {
  const limits: Limits = { min, max, step };
  const theme = useTheme();
  const shape = shapeOf(theme, scale);
  const [now, change] = useValue(value, defaultValue ?? snap(min + (max - min) / 2, limits), onValueChange);
  const text = format ? format(now) : String(now);
  const put = (next: number) => {
    const kept = snap(next, limits);
    if (kept !== now) change(kept);
  };
  const { node, handlers, measure } = useDrag({
    values: [now],
    limits,
    shape,
    disabled,
    put: (_, next) => put(next),
    restore: ([before]) => before !== now && change(before!),
  });
  const control = useControl(rest, () => node.current?.focus(), text);
  const { focused, spoken } = useAdjust({
    value: now,
    limits,
    text,
    formatted: format !== undefined,
    disabled,
    put,
    onFocus,
    onBlur,
  });
  const share = shareOf(now, limits);
  return (
    <View style={[{ alignSelf: 'stretch', minWidth: 0 }, disabled && { opacity: 0.45 }, style]}>
      <View
        {...rest}
        {...control.spoken}
        {...spoken}
        {...handlers}
        {...slopOf(shape.height)}
        ref={node}
        onLayout={(event) => {
          measure(event.nativeEvent.layout.width);
          onLayout?.(event);
        }}
        style={[
          { height: shape.height, justifyContent: 'center', pointerEvents: 'box-only' },
          { borderRadius: Math.min(12, shape.radius) },
          onlyWeb,
          cursorOf(disabled),
          focused && { outlineWidth: 3, outlineStyle: 'solid', outlineColor: theme.ink, outlineOffset: 3 },
        ]}
      >
        <Track shape={shape} from={null} to={share} invalid={control.invalid} ramp={ramp} />
        <ThumbPlace shape={shape} share={share}>
          <View style={{ width: shape.w, height: shape.h, flexShrink: 0, transform: [{ translateY: shape.y }] }}>
            <ThumbPaint shape={shape} onRamp={ramp !== undefined} />
          </View>
        </ThumbPlace>
      </View>
      {marks && <Marks marks={marks} limits={limits} pad={shape.pad} />}
    </View>
  );
}

export type RangeValue = readonly [low: number, high: number];

export interface RangeProps extends Common {
  value?: RangeValue | undefined;
  defaultValue?: RangeValue | undefined;
  onValueChange?: ((value: [low: number, high: number]) => void) | undefined;
  gap?: number | undefined;
  text?: ((low: number, high: number) => string) | undefined;
  labels?: readonly [low: string, high: string] | undefined;
}

interface ThumbProps extends Omit<AdjustInput, 'formatted'> {
  shape: Shape;
  name: string;
  formatted: boolean;
  hold: (node: HostInstance | null) => void;
}

function RangeThumb({ shape, name, hold, ...input }: ThumbProps) {
  const { focused, spoken } = useAdjust(input);
  const { ink } = useTheme();
  return (
    <ThumbPlace shape={shape} share={shareOf(input.value, input.limits)}>
      <View
        {...spoken}
        ref={hold}
        aria-label={name}
        style={[
          { width: shape.w, height: shape.h, flexShrink: 0, borderRadius: shape.r },
          { transform: [{ translateY: shape.y }] },
          onlyWeb,
          focused && { outlineWidth: 3, outlineStyle: 'solid', outlineColor: ink, outlineOffset: 2 },
        ]}
      >
        <ThumbPaint shape={shape} />
      </View>
    </ThumbPlace>
  );
}

export function Range({
  value,
  min = 0,
  max = 100,
  step = 1,
  defaultValue = [min, max],
  onValueChange,
  gap = 0,
  scale = 'm',
  disabled = false,
  format,
  text,
  labels = ['From', 'To'],
  style,
  onLayout,
  ...rest
}: RangeProps): ReactElement {
  const limits: Limits = { min, max, step };
  const shape = shapeOf(useTheme(), scale);
  const [now, change] = useValue<RangeValue>(value, defaultValue, (next) => onValueChange?.([next[0], next[1]]));
  const thumbs = useRef<(HostInstance | null)[]>([]);
  const words = now.map((one) => (format ? format(one) : String(one)));
  const put = (thumb: number, next: number) => {
    const room = Math.max(0, gap);
    const kept = thumb
      ? Math.max(snap(next, limits), snap(now[0] + room, limits, 'up'))
      : Math.min(snap(next, limits), snap(now[1] - room, limits, 'down'));
    if (kept !== now[thumb]) change(thumb ? [now[0], kept] : [kept, now[1]]);
  };
  const { node, handlers, measure } = useDrag({
    values: now,
    limits,
    shape,
    disabled,
    put,
    grab: (thumb) => onWeb && thumbs.current[thumb]?.focus(),
    restore: ([low, high]) => (low !== now[0] || high !== now[1]) && change([low!, high!]),
  });
  const said = text ? text(now[0], now[1]) : `${words[0]} – ${words[1]}`;
  const control = useControl(rest, () => thumbs.current[0]?.focus(), said);
  const { 'aria-invalid': _, ...group } = control.spoken as Record<string, unknown>;
  const shares = now.map((one) => shareOf(one, limits)) as [number, number];
  const [low, high] = [Math.min(...shares), Math.max(...shares)];
  useEffect(() => {
    thumbs.current.length = 2;
  }, []);
  return (
    <View
      {...rest}
      {...group}
      {...handlers}
      {...slopOf(shape.height)}
      {...webOnly({ onMouseDown: (event: { preventDefault(): void }) => event.preventDefault() })}
      ref={node}
      role="group"
      onLayout={(event) => {
        measure(event.nativeEvent.layout.width);
        onLayout?.(event);
      }}
      style={[
        { height: shape.height, justifyContent: 'center', alignSelf: 'stretch', pointerEvents: 'box-only' },
        onlyWeb,
        cursorOf(disabled),
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      <Track shape={shape} from={low} to={high} invalid={control.invalid} />
      {([0, 1] as const).map((i) => (
        <RangeThumb
          key={i}
          hold={(host) => {
            thumbs.current[i] = host;
          }}
          shape={shape}
          name={!onWeb && control.label ? `${control.label}, ${labels[i]}` : labels[i]}
          value={now[i]}
          limits={limits}
          text={words[i]!}
          formatted={format !== undefined}
          disabled={disabled}
          put={(next) => put(i, next)}
        />
      ))}
    </View>
  );
}

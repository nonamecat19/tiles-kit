import { createContext, useContext, useId, useImperativeHandle, useRef } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Animated, View } from 'react-native';
import type { HostInstance, StyleProp, ViewProps, ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { evalNum } from '@tile-kit/themes';
import { InRow } from '../layout/axis';
import { meanOf } from '../surface/brush';
import { Paint, flat } from '../surface/paint';
import { Text } from '../text/text';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { Words, textOf } from '../text/words';
import { fade, toRgba } from '../theme/color';
import { Scope, useTheme } from '../theme/theme';
import { onWeb, webOnly } from '../web';
import { HEIGHTS, controlRadius } from './button';
import { Fault, Hint, useControl } from './field';
import type { ControlProps } from './field';
import { useMove } from './motion';
import { Pressable } from './pressable';
import type { PressState } from './pressable';
import { useMember, useRoving } from './roving';
import type { Roving } from './roving';
import { useValue } from './value';

interface Group {
  value: string | undefined;
  choose: (value: string) => void;
  invalid: boolean;
  disabled: boolean;
  required: boolean;
  segments: { scale: Scale; wide: boolean; radius: number } | null;
  roving: Roving;
}

const GroupContext = createContext<Group | null>(null);

type On = boolean | 'mixed';
type Kind = 'checkbox' | 'radio' | 'switch';

export interface ToggleProps extends ControlProps {
  ref?: Ref<HostInstance> | undefined;
  scale?: Scale | undefined;
  disabled?: boolean | undefined;
  style?: StyleProp<ViewStyle>;
  testID?: string | undefined;
}
export type ToggleText = { children: ReactNode; hint?: ReactNode } | { children?: undefined; hint?: undefined };

const FACTORS: Readonly<Record<Kind, Record<Scale, number>>> = {
  checkbox: { s: 0.8334, m: 1, l: 1.1667 },
  radio: { s: 0.8334, m: 1, l: 1.1667 },
  switch: { s: 0.8334, m: 1, l: 1.25 },
};

const LIGHT = 'rgba(247, 247, 247, 1)';
const DARK = 'rgba(11, 11, 11, 1)';
const brightness = (color: string) => {
  const [r, g, b] = toRgba(color).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return r! * 0.2126 + g! * 0.7152 + b! * 0.0722;
};

interface MarkProps {
  on: On;
  factor: number;
  state: PressState;
  invalid: boolean;
}

const ringOf = (state: PressState, ink: string): ViewStyle | null =>
  state.focused ? { outlineWidth: 3, outlineStyle: 'solid', outlineColor: ink, outlineOffset: 3 } : null;

function Box({ kind, on, factor, state, invalid }: MarkProps & { kind: 'checkbox' | 'radio' }) {
  const { skin, ink, inner, inputs, reducedMotion, forcedColors } = useTheme();
  const { check, button } = skin.controls;
  const shown = useMove(on ? 1 : 0);
  const side = 24 * factor;
  const round = kind === 'radio';
  const near = Math.min(7, 0.4 * (button.r ?? inner));
  const radius = round ? side / 2 : Math.min(side * 0.32, Math.max(evalNum(check.r, inputs, side), near));
  const fill = on ? (check.on.length ? check.on : flat(ink)) : check.fill;
  const sign = forcedColors
    ? 'CanvasText'
    : brightness(meanOf(on ? fill : flat(ink), inputs, ink)) > 0.18
      ? DARK
      : LIGHT;
  const inside = (round ? 10 : 14) * factor;
  return (
    <View
      style={[
        { width: side, height: side, borderRadius: radius, alignItems: 'center', justifyContent: 'center' },
        state.pressed && !reducedMotion && { transform: [{ scale: 0.9 }] },
        ringOf(state, ink),
      ]}
    >
      <Paint
        body={state.hovered ? [...flat(fade(ink, 0.14)), ...fill] : fill}
        rim={flat(ink)}
        ring={invalid ? 4 * factor : Math.max(2, check.line)}
        boxes={check.shadow}
        radius={radius}
        ink={ink}
        corner={round ? 'round' : undefined}
      />
      <Animated.View style={{ width: inside, height: inside, opacity: shown, transform: [{ scale: shown }] }}>
        <Svg width={inside} height={inside} viewBox="0 0 100 100" aria-hidden>
          {round ? (
            <Circle cx={50} cy={50} r={50} fill={sign} />
          ) : (
            <Path d={on === 'mixed' ? 'M4 36H96V64H4Z' : 'M0 54 14 39 38 63 85 10 100 24 39 92Z'} fill={sign} />
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}

const clamp = (least: number, value: number, most: number) => Math.max(least, Math.min(most, value));

function Lever({ on, factor: k, state, invalid }: MarkProps) {
  const { skin, ink, inner, wall, forcedColors } = useTheme();
  const { track, thumb } = skin.controls;
  const u = 0.65 * k;
  const line = clamp(16 * k, track.height * u, 28 * k);
  const least = Math.max(14 * k, line - 8 * k);
  const w = Math.round(clamp(least, thumb.w * u, 32 * k));
  const h = clamp(least, thumb.h * u, 30 * k);
  const pad = Math.max(0, (line - h) / 2);
  const over = clamp(0, h - line, 1.5);
  const travel = 24 * k;
  const height = Math.max(24, line, h);
  const at = useMove(on ? travel : 0, { native: false });
  const radius = (track.r ?? inner) * 1;
  const pill = 2 * thumb.r >= thumb.w - 0.5;
  const thumbRadius = pill ? Math.min(w, h) / 2 : thumb.r * u;
  const edge = invalid ? 4 : state.hovered ? 3 : 2;
  const onHot = skin.button.onHot;
  const own = thumb.fill.some(({ paint }) => paint.type !== 'solid') || skin.controls.thumb.shadow.length > 0;
  const fill = own ? thumb.fill : flat(on ? onHot : ink);
  return (
    <View
      style={[{ width: w + 2 * pad + travel, height, justifyContent: 'center', borderRadius: 6 }, ringOf(state, ink)]}
    >
      <View style={{ height: line }}>
        <Paint
          body={on ? flat(skin.hot) : track.fill}
          rim={flat(ink)}
          ring={forcedColors && on ? 3 : edge}
          radius={Math.min(radius, line / 2)}
          ink={ink}
        />
      </View>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
        <Animated.View style={{ width: at }} />
        <View
          style={{
            width: w,
            height: h,
            marginHorizontal: pad,
            alignSelf: 'center',
            transform: [{ translateY: thumb.y * u }],
          }}
        >
          <Paint
            body={fill}
            rim={flat(on ? onHot : ink)}
            ring={forcedColors ? 3 : on ? Math.max(1, edge - over) : edge}
            boxes={[
              ...(on && over > 0 ? [{ dx: 0, dy: 0, blur: 0, spread: over, inset: false, color: { ink: 1 } }] : []),
              ...thumb.shadow,
            ]}
            radius={thumbRadius}
            ink={ink}
            corner={pill ? 'round' : wall.corner}
          />
        </View>
      </View>
    </View>
  );
}

interface ChoiceProps extends ToggleProps {
  kind: Kind;
  on: On;
  text: ReactNode;
  hint: ReactNode;
  invalid?: boolean;
  onPress: () => void;
  extra?: object;
}

function Choice({
  kind,
  on,
  text,
  hint,
  scale,
  disabled,
  required,
  onPress,
  extra,
  ref,
  style,
  testID,
  ...own
}: ChoiceProps): ReactElement {
  const id = useId();
  const host = useRef<HostInstance | null>(null);
  useImperativeHandle(ref, () => host.current!, []);
  const group = useContext(GroupContext);
  const segments = group?.segments ?? null;
  const theme = useTheme();
  const { skin, ink } = theme;
  const size = segments?.scale ?? scale ?? 'm';
  const factor = FACTORS[kind][size];
  const font = theme.size * SCALES[size];
  const height = HEIGHTS[size];
  const named = text != null;
  const ownName = own['aria-label'] !== undefined || own['aria-labelledby'] !== undefined;
  const names =
    !named || ownName
      ? own
      : onWeb
        ? { ...own, 'aria-labelledby': `${id}-text` }
        : { ...own, 'aria-label': textOf(text) };
  const control = useControl({ ...names, required }, () => host.current?.focus());
  const spoken = { ...control.spoken, id: own.id } as Record<string, unknown>;
  const invalid = control.invalid || (group?.invalid ?? false);
  if (onWeb) {
    if (hint != null) spoken['aria-describedby'] = [`${id}-hint`, spoken['aria-describedby']].filter(Boolean).join(' ');
    spoken['aria-invalid'] = (kind !== 'radio' && invalid) || undefined;
    if (kind === 'radio') spoken['aria-required'] = undefined;
  } else if (hint != null) spoken['accessibilityHint'] = textOf(hint);
  const star = kind !== 'radio' && required ? '\u00a0*' : null;
  const props = {
    ...spoken,
    ...extra,
    role: kind,
    'aria-checked': on,
    disabled,
    testID,
    onPress,
    sink: 0,
    ref: host,
  };

  if (segments) {
    const chosen = on !== false;
    const inside = chosen ? skin.button.on : ink;
    const inset = Math.max(0, segments.radius - 4);
    return (
      <Pressable
        {...props}
        radius={inset}
        ink={inside}
        ring={-5}
        layer={!chosen}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: font * 0.5,
            minWidth: height - 8,
            minHeight: height - 8,
            maxWidth: '100%',
            flexShrink: 1,
            paddingHorizontal: height * 0.36,
            paddingVertical: font * 0.2,
          },
          segments.wide && { flexGrow: 1 },
          style,
        ]}
      >
        {chosen && <Paint body={flat(ink)} rim={flat(ink)} ring={theme.forcedColors ? 3 : 0} radius={inset} />}
        <Scope ink={inside} size={font}>
          <View
            id={`${id}-text`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: font * 0.5, flexShrink: 1, minWidth: 0 }}
          >
            <InRow value>
              <Words align="center" style={{ lineHeight: font * 1.2 }}>
                {text}
              </Words>
            </InRow>
          </View>
        </Scope>
      </Pressable>
    );
  }

  const mark = (state: PressState) =>
    kind === 'switch' ? (
      <Lever {...{ on, factor, state, invalid }} />
    ) : (
      <Box {...{ kind, on, factor, state, invalid }} />
    );
  if (!named)
    return (
      <Pressable {...props} layer={false} ring={false} style={[{ alignSelf: 'flex-start', flexShrink: 0 }, style]}>
        {mark}
      </Pressable>
    );
  const line = Math.max(24 * factor, font * 1.35);
  return (
    <Pressable
      {...props}
      layer={false}
      ring={false}
      style={[
        {
          flexDirection: 'row',
          alignItems: kind === 'switch' && hint == null ? 'center' : 'flex-start',
          gap: font * 0.7,
          minHeight: height,
          paddingVertical: Math.max(0, (height - line) / 2),
        },
        style,
      ]}
    >
      {(state) => {
        const side = <View style={{ minHeight: line, justifyContent: 'center', flexShrink: 0 }}>{mark(state)}</View>;
        return (
          <>
            {kind !== 'switch' && side}
            <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }}>
              <Scope size={font}>
                <InRow value={false}>
                  <View
                    id={`${id}-text`}
                    style={{ flexDirection: 'row', alignItems: 'center', minHeight: line, gap: font * 0.4 }}
                  >
                    <InRow value>
                      <Words>
                        {text}
                        {star}
                      </Words>
                    </InRow>
                  </View>
                  {hint != null && <Hint id={`${id}-hint`}>{hint}</Hint>}
                </InRow>
              </Scope>
            </View>
            {kind === 'switch' && side}
          </>
        );
      }}
    </Pressable>
  );
}

interface Checkable {
  checked?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  onValueChange?: ((checked: boolean) => void) | undefined;
}

export type CheckboxProps = ToggleProps & ToggleText & Checkable & { indeterminate?: boolean | undefined };
export type SwitchProps = ToggleProps & ToggleText & Checkable;

export function Checkbox({
  checked,
  defaultChecked = false,
  onValueChange,
  indeterminate = false,
  children,
  hint,
  disabled,
  ...rest
}: CheckboxProps): ReactElement {
  const group = useContext(GroupContext);
  const [now, change] = useValue(checked, defaultChecked, onValueChange);
  return (
    <Choice
      {...rest}
      kind="checkbox"
      on={indeterminate ? 'mixed' : now}
      text={children}
      hint={hint}
      disabled={disabled ?? group?.disabled}
      onPress={() => change(!now)}
    />
  );
}

export function Switch({
  checked,
  defaultChecked = false,
  onValueChange,
  children,
  hint,
  disabled,
  ...rest
}: SwitchProps): ReactElement {
  const group = useContext(GroupContext);
  const [now, change] = useValue(checked, defaultChecked, onValueChange);
  return (
    <Choice
      {...rest}
      kind="switch"
      on={now}
      text={children}
      hint={hint}
      disabled={disabled ?? group?.disabled}
      onPress={() => change(!now)}
    />
  );
}

export type RadioProps = Omit<ToggleProps, 'required'> &
  ToggleText & {
    value: string;
    checked?: boolean | undefined;
    onValueChange?: ((value: string) => void) | undefined;
  };

export function Radio({
  value,
  checked,
  onValueChange,
  children,
  hint,
  disabled,
  ref,
  ...rest
}: RadioProps): ReactElement {
  const group = useContext(GroupContext);
  const on = checked ?? (group !== null && group.value === value);
  const off = disabled ?? group?.disabled ?? false;
  const choose = () => {
    if (on) return;
    onValueChange?.(value);
    group?.choose(value);
  };
  const { node, props } = useMember(group?.roving ?? null, { checked: on, disabled: off, choose });
  useImperativeHandle(ref, () => node.current!, [node]);
  return (
    <Choice
      {...rest}
      ref={node}
      kind="radio"
      on={on}
      text={children}
      hint={hint}
      disabled={off}
      onPress={choose}
      extra={props}
    />
  );
}

export interface ChoicesProps extends Omit<ViewProps, 'id'> {
  legend: ReactNode;
  hideLegend?: boolean | undefined;
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  look?: 'segments' | undefined;
  scale?: Scale | undefined;
  wide?: boolean | undefined;
  hint?: ReactNode;
  error?: ReactNode;
  disabled?: boolean | undefined;
  required?: boolean | undefined;
}

export function Choices({
  legend,
  hideLegend = false,
  value,
  defaultValue = '',
  onValueChange,
  look,
  scale = 'm',
  wide = false,
  hint,
  error,
  disabled = false,
  required = false,
  children,
  ...rest
}: ChoicesProps): ReactElement {
  const id = useId();
  const { skin, inner, ink, size } = useTheme();
  const [now, choose] = useValue(value, defaultValue, onValueChange);
  const roving = useRoving();
  const radius = controlRadius(skin, inner);
  const invalid = error != null && error !== '';
  const radios = roving.count > 0;
  const group: Group = {
    value: now,
    choose,
    invalid,
    disabled,
    required,
    segments: look === 'segments' ? { scale, wide, radius } : null,
    roving,
  };
  const described = [hint != null && `${id}-hint`, invalid && `${id}-error`].filter(Boolean).join(' ');
  return (
    <View
      role={radios ? 'radiogroup' : 'group'}
      {...(hideLegend || !onWeb ? { 'aria-label': textOf(legend) } : { 'aria-labelledby': `${id}-legend` })}
      {...webOnly({
        'aria-describedby': described || undefined,
        'aria-invalid': (radios && invalid) || undefined,
        'aria-required': (radios && required) || undefined,
        'aria-disabled': disabled || undefined,
      })}
      {...rest}
    >
      {!hideLegend && (
        <Text id={`${id}-legend`} scale="s" style={{ marginBottom: size * 0.2 }}>
          {legend}
          {required && '\u00a0*'}
        </Text>
      )}
      {hint != null && (
        <View style={{ marginBottom: size * 0.4 }}>
          <Hint id={`${id}-hint`}>{hint}</Hint>
        </View>
      )}
      <GroupContext value={group}>
        {look === 'segments' ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              padding: 4,
              maxWidth: '100%',
              alignSelf: wide ? 'stretch' : 'flex-start',
            }}
          >
            <Paint body={skin.tint} rim={invalid ? flat(ink) : null} ring={3} radius={radius} />
            {children}
          </View>
        ) : (
          children
        )}
      </GroupContext>
      <Fault id={`${id}-error`}>{error}</Fault>
    </View>
  );
}

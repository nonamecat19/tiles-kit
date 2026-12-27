import { useImperativeHandle, useRef, useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { TextInput, View } from 'react-native';
import type { StyleProp, TextInputInstance, TextInputProps, TextStyle, ViewStyle } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { InRow } from '../layout/axis';
import { Paint, flat, hexOf } from '../surface/paint';
import type { PaintProps } from '../surface/paint';
import { SCALES, faceOf } from '../text/type';
import type { Scale } from '../text/type';
import { fade } from '../theme/color';
import { Scope, useTheme } from '../theme/theme';
import type { ThemeState } from '../theme/theme';
import { webOnly } from '../web';
import { HEIGHTS, controlRadius } from './button';
import { useControl } from './field';
import type { Control, ControlProps } from './field';

export interface FrameState {
  toned?: boolean | undefined;
  focused?: boolean | undefined;
  hovered?: boolean | undefined;
  invalid?: boolean | undefined;
  still?: boolean | undefined;
}

export function frameOf(theme: ThemeState, state: FrameState): { ink: string; paint: PaintProps } {
  const { skin } = theme;
  const strong = state.focused || state.invalid;
  const ring = strong ? (state.focused && state.invalid ? 4 : 3) : 1.5;
  const lineOf = (ink: string, rest: number) => flat(strong || state.hovered ? ink : fade(ink, rest));
  if (state.toned) {
    const paint = { body: skin.body, rim: lineOf(skin.ink, 0.28), ring: strong ? ring : 1, shadow: skin.shadow };
    return { ink: skin.ink, paint };
  }
  const ink = state.still ? theme.ink : (skin.field.ink ?? theme.ink);
  const halo = {
    dx: 0,
    dy: 0,
    blur: 0,
    spread: 1.5,
    inset: false,
    color: hexOf(theme.ink),
  };
  return {
    ink,
    paint: {
      body: state.still ? null : (skin.field.fill ?? skin.tint),
      rim: lineOf(ink, 0.62),
      ring,
      boxes: [...(strong ? [halo] : []), ...((!state.still && skin.field.shadow) || [])],
    },
  };
}

type Owned = 'style' | 'ref' | 'value' | 'defaultValue' | 'editable' | 'multiline' | 'numberOfLines' | 'rows' | 'id';

export interface FieldInputProps extends Omit<TextInputProps, Owned | keyof ControlProps>, ControlProps {
  ref?: Ref<TextInputInstance> | undefined;
  style?: StyleProp<ViewStyle>;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  disabled?: boolean | undefined;
}

type Slot = ReactNode | ((control: Control) => ReactNode);
const slotOf = (slot: Slot, control: Control) => (typeof slot === 'function' ? slot(control) : slot);

export interface TextBoxProps extends FieldInputProps {
  value: string;
  rows?: number | undefined;
  most?: number | undefined;
  lead?: Slot;
  trail?: Slot;
  tight?: readonly [start: boolean, end: boolean] | undefined;
  output?: string | undefined;
  spokenMore?: ((control: Control) => object) | undefined;
  lineStyle?: StyleProp<TextStyle>;
}

export const LINE = 1.4;

export function TextBox({
  ref,
  style,
  tone,
  scale = 'm',
  disabled = false,
  readOnly = false,
  required,
  value,
  rows,
  most,
  lead,
  trail,
  tight = [false, false],
  output,
  spokenMore,
  lineStyle,
  onFocus,
  onBlur,
  ...rest
}: TextBoxProps): ReactElement {
  const node = useRef<TextInputInstance | null>(null);
  const theme = useTheme(tone);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  useImperativeHandle(ref, () => node.current!, []);
  const focus = () => {
    if (!disabled) node.current?.focus();
  };
  const control = useControl({ ...rest, required }, focus, output);
  const { ink, paint } = frameOf(theme, {
    toned: tone !== undefined,
    still: readOnly && !disabled,
    focused,
    hovered: hovered && !disabled,
    invalid: control.invalid,
  });
  const radius = controlRadius(theme.skin, theme.inner);
  const height = HEIGHTS[scale];
  const font = theme.size * SCALES[scale];
  const text = Math.max(16, font);
  const gap = font * 0.5;
  const space = Math.max(0, Math.max(14, radius * 0.7) - 4 - gap);
  const edge = Math.max(font * 0.4, (height - text * LINE) / 2);
  const tall: TextStyle | null =
    rows === undefined
      ? null
      : {
          lineHeight: text * LINE,
          textAlignVertical: 'top',
          paddingVertical: edge,
          minHeight: rows * text * LINE + 2 * edge,
          maxHeight: Math.max(rows, most ?? rows) * text * LINE + 2 * edge,
          ...webOnly({ fieldSizing: 'content', overflowWrap: 'break-word' }),
        };
  return (
    <View
      {...webOnly({ onMouseEnter: () => setHovered(true), onMouseLeave: () => setHovered(false) })}
      onStartShouldSetResponder={(event) => !disabled && (event.target as unknown) !== node.current}
      onResponderRelease={focus}
      style={[
        {
          flexDirection: 'row',
          alignItems: rows === undefined ? 'center' : 'flex-end',
          gap,
          paddingHorizontal: 4,
          minHeight: height,
          minWidth: 0,
          alignSelf: 'stretch',
        },
        disabled && { opacity: 0.5 },
        webOnly({ cursor: disabled ? 'not-allowed' : 'text' }),
        style,
      ]}
    >
      <Paint {...paint} radius={radius} ink={ink} />
      <Scope tone={tone} ink={ink} size={font} inner={Math.max(0, radius - 4)}>
        <InRow value>
          {!tight[0] && <View style={{ width: space }} />}
          {slotOf(lead, control)}
          <TextInput
            placeholderTextColor={ink}
            {...rest}
            {...control.spoken}
            {...spokenMore?.(control)}
            {...webOnly({ disabled })}
            ref={node}
            value={value}
            multiline={rows !== undefined}
            editable={!disabled}
            readOnly={readOnly || disabled}
            aria-disabled={disabled || undefined}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            style={[
              {
                position: 'relative',
                flexGrow: 1,
                flexShrink: 1,
                flexBasis: 0,
                minWidth: 0,
                minHeight: height,
                paddingVertical: 0,
                paddingHorizontal: 0,
                color: ink,
                fontSize: text,
              },
              faceOf(theme, 'text', theme.type.weight),
              value === '' && rest.placeholder ? { fontStyle: 'italic' } : null,
              tall,
              webOnly({ outlineWidth: 0, cursor: disabled ? 'not-allowed' : 'text' }),
              lineStyle,
            ]}
          />
          {slotOf(trail, control)}
          {!tight[1] && <View style={{ width: space }} />}
        </InRow>
      </Scope>
    </View>
  );
}

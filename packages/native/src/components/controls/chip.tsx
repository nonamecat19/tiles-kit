import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { InRow } from '../layout/axis';
import { HAIRLINE } from '../layout/divider';
import { Paint, flat } from '../surface/paint';
import type { PaintProps } from '../surface/paint';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { fade } from '../theme/color';
import { Scope, useTheme } from '../theme/theme';
import { controlRadius } from './button';
import { Glyph } from './glyph';
import { Pressable } from './pressable';
import type { PressableProps } from './pressable';

export interface ChipParts {
  children: ReactNode;
  icon?: ReactNode;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  style?: StyleProp<ViewStyle>;
}

export type ChipPlainProps = ChipParts & {
  pressed?: undefined;
  onRemove?: undefined;
  removeLabel?: undefined;
  disabled?: undefined;
  onPress?: undefined;
} & Omit<ViewProps, keyof ChipParts>;

export type ChipToggleProps = ChipParts & {
  pressed: boolean;
  onRemove?: undefined;
  removeLabel?: undefined;
} & Omit<PressableProps, keyof ChipParts | 'pressed' | 'radius' | 'ink' | 'layer' | 'ring' | 'sink'>;

export type ChipRemoveProps = ChipParts & {
  pressed?: undefined;
  onRemove: () => void;
  removeLabel: string;
  disabled?: boolean | undefined;
  onPress?: undefined;
} & Omit<ViewProps, keyof ChipParts>;

type AnyChip = ChipParts & {
  pressed?: boolean | undefined;
  onRemove?: (() => void) | undefined;
  removeLabel?: string | undefined;
  disabled?: boolean | undefined;
};

const HEIGHTS: Readonly<Record<Scale, number>> = { s: 28, m: 36, l: 44 };
const SIZES: Readonly<Record<Scale, number>> = { s: 0.8, m: 0.9, l: 1 };

export function Chip(props: ChipToggleProps): ReactElement;
export function Chip(props: ChipRemoveProps): ReactElement;
export function Chip(props: ChipPlainProps): ReactElement;
export function Chip({
  icon,
  tone,
  scale = 'm',
  pressed,
  onRemove,
  removeLabel,
  disabled,
  children,
  style,
  ...rest
}: AnyChip): ReactElement {
  const { skin, size, inner, ink: own } = useTheme(tone);
  const height = HEIGHTS[scale];
  const font = size * SIZES[scale];
  const radius = Math.min(controlRadius(skin, inner), height / 2);
  const solid = Boolean(pressed) && !tone;
  const ink = solid ? skin.button.on : own;
  const rim = pressed ? { rim: flat(own), ring: 3 } : { rim: flat(fade(own, HAIRLINE)), ring: 1 };
  const paint: PaintProps = { body: solid ? flat(own) : tone ? skin.small : skin.tint, ...rim };
  const box: StyleProp<ViewStyle> = [
    {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'flex-start',
      maxWidth: '100%',
      flexShrink: 1,
      minHeight: height,
    },
    style,
  ];
  const inside = (
    <>
      <Paint {...paint} radius={radius} ink={own} />
      <Scope tone={tone} ink={ink} size={font}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            flexShrink: 1,
            minWidth: 0,
            gap: font * 0.45,
            paddingHorizontal: height * 0.36,
            paddingVertical: font * 0.25,
          }}
        >
          <InRow value>
            <Words>{icon}</Words>
            <Words style={{ lineHeight: font * 1.2 }}>{children}</Words>
          </InRow>
        </View>
        {onRemove && (
          <Pressable
            aria-label={removeLabel}
            disabled={disabled}
            onPress={onRemove}
            radius={radius}
            ink={ink}
            ring={-4}
            sink={0}
            style={{
              width: height,
              alignSelf: 'stretch',
              alignItems: 'center',
              justifyContent: 'center',
              marginHorizontal: -height * 0.1,
            }}
          >
            <Glyph name="remove" size={font * 1.2} />
          </Pressable>
        )}
      </Scope>
    </>
  );
  if (pressed === undefined)
    return (
      <View {...rest} style={box}>
        {inside}
      </View>
    );
  return (
    <Pressable {...rest} {...{ pressed, disabled, radius }} ink={solid ? skin.button.on : own} ring={-4} style={box}>
      {inside}
    </Pressable>
  );
}

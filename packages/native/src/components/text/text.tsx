import { createContext, useContext } from 'react';
import type { ReactElement, Ref } from 'react';
import { Text as Base } from 'react-native';
import type { TextInstance, TextProps as BaseProps, TextStyle } from 'react-native';
import { InRow } from '../layout/axis';
import { useTheme } from '../theme/theme';
import { webOnly } from '../web';
import { SCALES, alignOf, faceOf } from './type';
import type { Scale, TextAlign } from './type';

const Inside = createContext(false);

export interface TextProps extends Omit<BaseProps, 'ref'> {
  ref?: Ref<TextInstance> | undefined;
  scale?: Scale | undefined;
  muted?: boolean | undefined;
  num?: boolean | undefined;
  weight?: number | undefined;
  align?: TextAlign | undefined;
}

export function Text({ scale, muted, num, weight, align, style, ...rest }: TextProps): ReactElement {
  const theme = useTheme();
  const inside = useContext(Inside);
  const inRow = useContext(InRow);
  const { type, skin, ink } = theme;
  const size = theme.size * SCALES[scale ?? 'm'];
  const own: TextStyle = {
    ...(!inside || scale ? { fontSize: size, lineHeight: size * 1.35 } : {}),
    ...(!inside || muted !== undefined ? { color: muted ? skin.muted : ink } : {}),
    ...(!inside || num || weight !== undefined
      ? faceOf(theme, num ? 'num' : 'text', weight ?? (num ? type.num.weight : type.weight))
      : {}),
    ...(num ? { fontVariant: ['tabular-nums'], letterSpacing: type.num.space * size } : {}),
    ...(align ? alignOf(align) : {}),
    ...(inRow && !inside ? { flexShrink: 1, minWidth: 0 } : {}),
  };
  return (
    <Inside value={true}>
      <Base {...rest} style={[own, style]} />
    </Inside>
  );
}

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface HeadingProps extends Omit<BaseProps, 'ref' | 'role'> {
  ref?: Ref<TextInstance> | undefined;
  level?: HeadingLevel | undefined;
  align?: TextAlign | undefined;
}

const LEVELS: Readonly<Record<HeadingLevel, number>> = { 1: 1.8, 2: 1.45, 3: 1.2, 4: 1.06, 5: 1, 6: 0.9 };

export function Heading({ level = 2, align, style, ...rest }: HeadingProps): ReactElement {
  const theme = useTheme();
  const inRow = useContext(InRow);
  const size = theme.size * LEVELS[level];
  return (
    <Inside value={true}>
      <Base
        role="heading"
        {...webOnly({ 'aria-level': level })}
        {...rest}
        style={[
          { fontSize: size, lineHeight: size * 1.2, color: theme.ink },
          faceOf(theme, 'text', Math.max(600, theme.type.weight)),
          align && alignOf(align),
          inRow && { flexShrink: 1, minWidth: 0 },
          style,
        ]}
      />
    </Inside>
  );
}

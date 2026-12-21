import { cloneElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';
import Svg from 'react-native-svg';
import { useTheme } from '../theme/theme';

export interface IconLook {
  size: number;
  color: string;
}

export interface IconProps extends Omit<ViewProps, 'children'> {
  children: ReactElement | ((look: IconLook) => ReactNode);
  size?: number | undefined;
  color?: string | undefined;
  label?: string | undefined;
}

const OUTLINE = { fill: 'none', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

function dressed(icon: ReactElement<Record<string, unknown>>, { size, color }: IconLook): ReactElement {
  if (icon.type !== Svg) return cloneElement(icon, { size, color, ...icon.props });
  const filled = icon.props['fill'] !== undefined;
  return cloneElement(icon, {
    width: size,
    height: size,
    color,
    ...(filled ? {} : { ...OUTLINE, stroke: color }),
    ...icon.props,
  });
}

export function Icon({ children, size, color, label, style, ...rest }: IconProps): ReactElement {
  const theme = useTheme();
  const look: IconLook = {
    size: size ?? theme.size * 1.3,
    color: color ?? (theme.forcedColors ? 'CanvasText' : theme.ink),
  };
  const named = label === undefined ? undefined : { role: 'img' as const, 'aria-label': label, accessible: true };
  const hidden = { 'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' as const };
  return (
    <View
      {...(named ?? hidden)}
      {...rest}
      style={[
        { width: look.size, height: look.size, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
        style,
      ]}
    >
      {typeof children === 'function'
        ? children(look)
        : dressed(children as ReactElement<Record<string, unknown>>, look)}
    </View>
  );
}

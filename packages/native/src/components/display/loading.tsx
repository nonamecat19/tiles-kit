import type { ReactElement, ReactNode } from 'react';
import { Animated, View } from 'react-native';
import type { ViewProps } from 'react-native';
import { controlRadius } from '../controls/button';
import { InRow } from '../layout/axis';
import { useLoop } from '../motion/loop';
import { cornerStyle } from '../surface/paint';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { Words, textOf } from '../text/words';
import { fade } from '../theme/color';
import { useTheme } from '../theme/theme';

export interface SpinnerProps extends Omit<ViewProps, 'children'> {
  label: ReactNode;
  hideLabel?: boolean | undefined;
  scale?: Scale | undefined;
}

const RINGS: Readonly<Record<Scale, readonly [size: number, line: number]>> = { s: [16, 2], m: [22, 3], l: [40, 5] };

export function Spinner({ label, hideLabel = false, scale = 'm', style, ...rest }: SpinnerProps): ReactElement {
  const { ink, size, reducedMotion } = useTheme();
  const turn = useLoop(!reducedMotion, { seconds: 0.9 });
  const [side, line] = RINGS[scale];
  const faint = fade(ink, 0.22);
  const circle = { width: side, height: side, borderRadius: side / 2, borderWidth: line, flexShrink: 0 };
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <View
      role="status"
      aria-label={textOf(label)}
      accessible
      {...rest}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: size * 0.6, minWidth: 0, maxWidth: '100%' }, style]}
    >
      {reducedMotion ? (
        <View aria-hidden style={[circle, { borderColor: ink, borderStyle: 'dotted' }]} />
      ) : (
        <Animated.View
          aria-hidden
          style={[
            circle,
            {
              borderStyle: 'solid',
              borderTopColor: ink,
              borderRightColor: faint,
              borderBottomColor: faint,
              borderLeftColor: faint,
              transform: [{ rotate }],
            },
          ]}
        />
      )}
      {!hideLabel && (
        <InRow value={true}>
          <Words scale={scale}>{label}</Words>
        </InRow>
      )}
    </View>
  );
}

export interface SkeletonProps extends Omit<ViewProps, 'children'> {
  shape?: 'line' | 'block' | 'circle' | undefined;
  scale?: Scale | undefined;
}

const CIRCLES: Readonly<Record<Scale, number>> = { s: 28, m: 40, l: 64 };

export function Skeleton({ shape = 'line', scale = 'm', style, ...rest }: SkeletonProps): ReactElement {
  const { ink, size, skin, inner, wall, reducedMotion, forcedColors } = useTheme();
  const pulse = useLoop(!reducedMotion, { seconds: 1.1, back: true });
  const radius = controlRadius(skin, inner);
  const side = CIRCLES[scale];
  const font = size * SCALES[scale];
  const shapes = {
    line: {
      height: font * 0.8,
      marginVertical: font * 0.275,
      ...cornerStyle(Math.min(radius, font * 0.4), wall.corner),
    },
    block: { height: 96, ...cornerStyle(radius, wall.corner) },
    circle: { width: side, height: side, borderRadius: side / 2, flexShrink: 0 },
  };
  return (
    <Animated.View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      {...rest}
      style={[
        { maxWidth: '100%', backgroundColor: fade(ink, 0.16) },
        shapes[shape],
        forcedColors && { borderWidth: 1, borderStyle: 'solid' },
        { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.45] }) },
        style,
      ]}
    />
  );
}

export interface LoadingProps extends ViewProps {
  label: ReactNode;
  lines?: number | undefined;
  children?: ReactNode;
}

export function Loading({ label, lines = 3, style, children, ...rest }: LoadingProps): ReactElement {
  return (
    <View
      role="status"
      aria-busy
      aria-label={textOf(label)}
      accessible
      {...rest}
      style={[{ gap: 8, minWidth: 0 }, style]}
    >
      {children == null ? (
        Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} style={i > 0 && i === lines - 1 ? { width: '60%' } : undefined} />
        ))
      ) : (
        <Words>{children}</Words>
      )}
    </View>
  );
}

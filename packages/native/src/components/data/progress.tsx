import { useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { ViewProps } from 'react-native';
import type { StatusKind } from '@tiles-kit/themes';
import Svg, { Circle, Path } from 'react-native-svg';
import { InRow } from '../layout/axis';
import { useLoop } from '../motion/loop';
import { meanOf, solidOf } from '../surface/brush';
import { Paint, cornerStyle } from '../surface/paint';
import { Text } from '../text/text';
import type { Scale } from '../text/type';
import { Words, textOf } from '../text/words';
import { fade } from '../theme/color';
import { useTheme } from '../theme/theme';
import { progressView } from './measure';
import type { ProgressOptions, ProgressView } from './measure';

const HEIGHTS: Readonly<Record<Scale, number>> = { s: 8, m: 14, l: 24 };
const RUNNER = 0.35;
const STRIPES = 9;

const spoken = ({ value, max, text }: ProgressView, label: string) => ({
  role: 'progressbar' as const,
  accessible: true,
  'aria-label': label,
  'aria-valuemin': 0,
  'aria-valuemax': max,
  'aria-valuenow': value ?? undefined,
  'aria-valuetext': text || undefined,
});

function useShare(share: number, still: boolean): Animated.Value {
  const [value] = useState(() => new Animated.Value(share));
  const last = useRef(share);
  useEffect(() => {
    if (last.current === share) return;
    last.current = share;
    if (still) {
      value.setValue(share);
      return;
    }
    const easing = Easing.out(Easing.ease);
    const move = Animated.timing(value, { toValue: share, duration: 400, easing, useNativeDriver: false });
    move.start();
    return () => {
      move.stop();
      value.setValue(share);
    };
  }, [share, still, value]);
  return value;
}

const percents = (value: Animated.Value, to: number) =>
  value.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${to * 100}%`] });

function Fill({ share, height, color }: { share: number; height: number; color: string }) {
  const { ink, reducedMotion, forcedColors } = useTheme();
  const width = percents(useShare(share, reducedMotion), 1);
  if (share === 0) return null;
  return (
    <Animated.View
      style={[
        { height, width, backgroundColor: color, borderColor: ink, borderStyle: 'solid', borderEndWidth: 2 },
        forcedColors && { height: 0, borderTopWidth: height },
      ]}
    />
  );
}

function Runner({ height, color }: { height: number; color: string }) {
  const { ink, reducedMotion, forcedColors } = useTheme();
  const at = useLoop(!reducedMotion, { seconds: 1.3, back: true, driver: false });
  const look = [
    {
      height,
      backgroundColor: color,
      borderColor: ink,
      borderStyle: 'solid',
      borderEndWidth: 2,
      borderStartWidth: 2,
    },
    forcedColors && { height: 0, borderTopWidth: height },
  ] as const;
  if (reducedMotion)
    return (
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {Array.from({ length: STRIPES }, (_, i) => (
          <View key={i} style={[...look, { width: `${50 / STRIPES}%` }]} />
        ))}
      </View>
    );
  return (
    <Animated.View
      style={[...look, { position: 'absolute', width: `${RUNNER * 100}%`, start: percents(at, 1 - RUNNER) }]}
    />
  );
}

export interface ProgressProps extends Omit<ViewProps, 'children'>, ProgressOptions {
  value: number | null;
  label: ReactNode;
  hideLabel?: boolean | undefined;
  kind?: StatusKind | undefined;
  scale?: Scale | undefined;
}

export function Progress({
  value,
  max,
  label,
  hideLabel = false,
  format,
  locale,
  waiting,
  kind,
  scale = 'm',
  style,
  ...rest
}: ProgressProps): ReactElement {
  const { size, ink, skin, inner, wall } = useTheme();
  const color = kind ? skin.status[kind].fill : skin.hot;
  const view = progressView(value, { max, format, locale, waiting });
  const height = HEIGHTS[scale];
  const radius = Math.min(skin.controls.track.r ?? inner, height / 2);
  const words = { fontSize: size * 0.9, lineHeight: size * 1.2 };
  const corners = cornerStyle(radius, wall.corner);
  return (
    <View style={[{ gap: size * 0.45, minWidth: 0 }, style]}>
      {!hideLabel && (
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 }}
        >
          <InRow value={true}>
            <Words style={words}>{label}</Words>
            {view.text !== '' && (
              <View>
                {skin.plate && <Paint body={skin.plate} radius={2} />}
                <Text style={[words, { fontVariant: ['tabular-nums'] }]}>{view.text}</Text>
              </View>
            )}
          </InRow>
        </View>
      )}
      <View {...spoken(view, textOf(label))} {...rest} style={[{ height, overflow: 'hidden' }, corners]}>
        <Paint body={skin.controls.track.fill} radius={radius} />
        {view.share === null ? <Runner {...{ height, color }} /> : <Fill share={view.share} {...{ height, color }} />}
        <View
          style={[
            StyleSheet.absoluteFill,
            corners,
            { borderWidth: 1.5, borderColor: fade(ink, 0.8), borderStyle: 'solid', pointerEvents: 'none' },
          ]}
        />
      </View>
    </View>
  );
}

export interface RingProps extends Omit<ViewProps, 'children'>, ProgressOptions {
  value: number | null;
  label: string;
  kind?: StatusKind | undefined;
  scale?: Scale | undefined;
}

const RINGS: Readonly<Record<Scale, readonly [size: number, band: number, font: number]>> = {
  s: [56, 8, 0.75],
  m: [88, 14, 1],
  l: [148, 22, 1.6],
};

function arc(middle: number, r: number, share: number): string {
  const angle = share * 2 * Math.PI;
  const [x, y] = [middle + r * Math.sin(angle), middle - r * Math.cos(angle)];
  return `M${middle} ${middle - r}A${r} ${r} 0 ${share > 0.5 ? 1 : 0} 1 ${x.toFixed(3)} ${y.toFixed(3)}`;
}

interface ArcProps {
  share: number;
  middle: number;
  r: number;
  band: number;
  color: string;
}

function Arc({ share, middle, r, band, color }: ArcProps) {
  const { ink, forcedColors } = useTheme();
  const line = forcedColors ? 'CanvasText' : ink;
  const hot = forcedColors ? 'Highlight' : color;
  const edge = 2 / (2 * Math.PI * r);
  if (share <= 0) return null;
  if (share >= 1)
    return (
      <>
        <Circle cx={middle} cy={middle} r={r} fill="none" stroke={line} strokeWidth={band} />
        <Circle cx={middle} cy={middle} r={r} fill="none" stroke={hot} strokeWidth={band - 4} />
      </>
    );
  const turn = `rotate(${edge * 360} ${middle} ${middle})`;
  return (
    <>
      <Path d={arc(middle, r, share)} fill="none" stroke={line} strokeWidth={band} />
      {share > 2 * edge && (
        <Path d={arc(middle, r, share - 2 * edge)} transform={turn} fill="none" stroke={hot} strokeWidth={band - 4} />
      )}
    </>
  );
}

export function Ring({
  value,
  max,
  label,
  format,
  locale,
  waiting,
  kind,
  scale = 'm',
  style,
  ...rest
}: RingProps): ReactElement {
  const { ink, skin, size, inputs, reducedMotion, forcedColors } = useTheme();
  const color = kind ? skin.status[kind].fill : skin.hot;
  const view = progressView(value, { max, format, locale, waiting });
  const { fontScale } = useWindowDimensions();
  const [wide, thick, font] = RINGS[scale];
  const [side, band] = [wide * Math.max(1, fontScale), thick * Math.max(1, fontScale)];
  const [middle, r] = [side / 2, (side - band) / 2];
  const waits = view.share === null;
  const turn = useLoop(waits && !reducedMotion, { seconds: 1.3 });
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const { fill } = skin.controls.track;
  const track = forcedColors ? 'Canvas' : (solidOf(fill, inputs, ink) ?? meanOf(fill, inputs, ink));
  const line = forcedColors ? 'CanvasText' : fade(ink, 0.8);
  const ring = { cx: middle, cy: middle, fill: 'none' };
  return (
    <View
      {...spoken(view, label)}
      {...rest}
      style={[{ width: side, height: side, flexShrink: 0, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <Svg width={side} height={side} viewBox={`0 0 ${side} ${side}`} style={StyleSheet.absoluteFill} aria-hidden>
        <Circle {...ring} r={r} stroke={track} strokeWidth={band} />
        <Circle {...ring} r={r + band / 2 - 0.75} stroke={line} strokeWidth={1.5} />
        <Circle {...ring} r={r - band / 2 + 0.75} stroke={line} strokeWidth={1.5} />
        {!waits && <Arc share={view.share!} {...{ middle, r, band, color }} />}
      </Svg>
      {waits && (
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }] }]}>
          <Svg width={side} height={side} viewBox={`0 0 ${side} ${side}`} aria-hidden>
            <Arc share={0.3} {...{ middle, r, band, color }} />
          </Svg>
        </Animated.View>
      )}
      {view.text !== '' && (
        <Text
          aria-hidden
          align="center"
          style={{ fontSize: size * font, lineHeight: size * font * 1.15, fontVariant: ['tabular-nums'] }}
        >
          {view.text}
        </Text>
      )}
    </View>
  );
}

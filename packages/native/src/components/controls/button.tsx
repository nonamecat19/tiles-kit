import { useEffect, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, Easing, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import type { StatusKind, Tone } from '@tile-kit/themes';
import { HAIRLINE } from '../layout/divider';
import { Edge } from '../surface/edge';
import type { EdgeProps } from '../surface/edge';
import { flat } from '../surface/paint';
import type { PaintProps } from '../surface/paint';
import { Text } from '../text/text';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { pieces } from '../text/words';
import { away, fade } from '../theme/color';
import { Scope, useTheme } from '../theme/theme';
import type { Skin } from '../theme/skin';
import { Pressable } from './pressable';
import type { PressableProps } from './pressable';

export interface ButtonLook {
  look?: 'hot' | 'soft' | 'line' | 'plain' | undefined;
  kind?: StatusKind | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  icon?: boolean | undefined;
  busy?: boolean | undefined;
  pressed?: boolean | undefined;
}

export interface ButtonProps
  extends ButtonLook, Omit<PressableProps, keyof ButtonLook | 'children' | 'radius' | 'ink' | 'layer' | 'sink'> {
  wide?: boolean | undefined;
  children?: ReactNode;
}

export const HEIGHTS: Readonly<Record<Scale, number>> = { s: 36, m: 44, l: 56 };

export const controlRadius = (skin: Skin, inner: number): number => skin.button.r ?? Math.min(22, inner);

interface Painted {
  ink: string;
  paint: EdgeProps;
  marked?: boolean;
  layer?: string;
}

const BAND = 3;

function statusLook(
  { look, pressed }: ButtonLook,
  { fill, on }: { fill: string; on: string },
  tint: PaintProps['body'],
  ink: string,
  ring: number,
): Painted {
  if (pressed || !look || look === 'hot') {
    const chosen = pressed && (!look || look === 'hot') ? { rim: flat(on), ring: 1.5 + BAND } : {};
    const line = { color: ink, ring: 1.5, forced: chosen.rim ? 3 : 1 };
    return { ink: on, paint: { body: flat(fill), ...chosen, line }, layer: away(on) };
  }
  if (look === 'plain') return { ink, paint: {}, marked: true };
  const line = { color: ink, ring: look === 'line' ? ring : 1 };
  return { ink, paint: { body: look === 'soft' ? tint : null, rim: flat(fill), ring: line.ring + BAND, line } };
}

function lookOf({ look, tone, pressed }: ButtonLook, skin: Skin, around: string, ring: number): Painted {
  const chosen = (ink: string): PaintProps => (pressed ? { rim: flat(ink), ring: 3 } : {});
  if (look === 'hot') {
    const ink = skin.button.onHot;
    return { ink, paint: { body: flat(skin.hot), ...chosen(ink) } };
  }
  if (look && !pressed) {
    const ink = tone ? skin.ink : around;
    const rim = look === 'soft' ? flat(fade(ink, HAIRLINE)) : look === 'line' ? flat(ink) : null;
    return { ink, paint: { body: look === 'soft' ? skin.tint : null, rim, ring: look === 'soft' ? 1 : ring } };
  }
  if (tone && !look)
    return { ink: skin.ink, paint: { body: skin.body, rim: skin.rim, shadow: skin.shadow, ...chosen(skin.ink) } };
  const ink = skin.button.on;
  return { ink, paint: { body: flat(tone ? skin.ink : around), ...(look ? {} : chosen(ink)) } };
}

function StatusDot({ fill, ink, size, corner }: { fill: string; ink: string; size: number; corner: boolean }) {
  return (
    <View
      aria-hidden
      style={[
        { width: size, height: size, flexShrink: 0, borderRadius: size / 2, backgroundColor: fill },
        { borderWidth: 1.5, borderColor: ink, borderStyle: 'solid' },
        corner && { position: 'absolute', top: 3, end: 3, pointerEvents: 'none' },
      ]}
    />
  );
}

function BusyBar({ ink, bottom }: { ink: string; bottom: number }) {
  const { reducedMotion } = useTheme();
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const half = { duration: reducedMotion ? 4000 : 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: false };
    const run = Animated.loop(
      Animated.sequence([
        Animated.timing(value, { toValue: 1, ...half }),
        Animated.timing(value, { toValue: 0, ...half }),
      ]),
    );
    run.start();
    return () => run.stop();
  }, [value, reducedMotion]);
  const start = value.interpolate({ inputRange: [0, 1], outputRange: ['0%', '65%'] });
  return (
    <View aria-hidden style={{ position: 'absolute', bottom, left: 8, right: 8, height: 4, pointerEvents: 'none' }}>
      <Animated.View
        style={{ position: 'absolute', start, width: '35%', height: 4, borderRadius: 2, backgroundColor: ink }}
      />
    </View>
  );
}

export function Button(props: ButtonProps): ReactElement {
  const { look, kind, tone: wanted, scale = 'm', icon = false, busy, pressed, wide, style, children, ...rest } = props;
  const tone = kind ? undefined : wanted;
  const theme = useTheme(tone);
  const { ink: around } = useTheme();
  const { skin, wall, size, inner, type } = theme;
  const height = HEIGHTS[scale];
  const radius = controlRadius(skin, inner);
  const font = size * SCALES[scale];
  const ring = Math.max(1.5, wall.ring);
  const given = { look, tone, pressed };
  const { ink, paint, marked, layer } = kind
    ? statusLook(given, skin.status[kind], skin.tint, around, ring)
    : lookOf(given, skin, around, ring);
  const box: StyleProp<ViewStyle> = icon
    ? { width: height, height, flexShrink: 0 }
    : {
        minHeight: height,
        minWidth: 0,
        flexShrink: 1,
        maxWidth: '100%',
        paddingHorizontal: height * 0.42,
        paddingVertical: font * 0.4,
      };
  return (
    <Pressable
      {...rest}
      {...{ busy, pressed, radius, ink, layer }}
      style={[
        { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: font * 0.55 },
        box,
        wide && { alignSelf: 'stretch' },
        style,
      ]}
    >
      {({ pressed: down }) => (
        <>
          <Edge {...paint} shadow={down && paint.shadow ? skin.press.shadow : paint.shadow} radius={radius} ink={ink} />
          <Scope tone={tone} ink={ink} size={font}>
            {pieces(
              marked && kind ? (
                <>
                  <StatusDot fill={skin.status[kind].fill} {...{ ink }} size={Math.round(font * 0.75)} corner={icon} />
                  {children}
                </>
              ) : (
                children
              ),
              (line) => (
                <View style={{ flexShrink: 1, opacity: busy ? 0.35 : 1 }}>
                  <Text weight={type.weight} align="center" style={{ lineHeight: font * 1.2 }}>
                    {line}
                  </Text>
                </View>
              ),
              (node) => (busy ? <View style={{ flexShrink: 0, opacity: 0.35 }}>{node}</View> : node),
            )}
          </Scope>
          {busy && <BusyBar ink={ink} bottom={paint.line?.ring ?? 0} />}
        </>
      )}
    </Pressable>
  );
}

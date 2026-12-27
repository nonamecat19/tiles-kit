import { useId, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewProps, ViewStyle } from 'react-native';
import Svg from 'react-native-svg';
import type { ResolvedBox, ResolvedDrop } from '@tiles-kit/themes';
import { outline } from '../../geometry/index';
import type { CornerStyle } from '../../settings';
import { boxShadow, dropShadow, toRgba } from '../theme/color';
import type { Layers } from '../theme/skin';
import { useTheme } from '../theme/theme';
import { meanOf, solidOf } from './brush';
import { Fill } from './layers';

export type Radius =
  | number
  | readonly [top: number, bottom: number]
  | readonly [topLeft: number, topRight: number, bottomRight: number, bottomLeft: number];

const BLEED = 1;
const ROUND_LIKE: Record<CornerStyle, number> = { round: 1, squircle: 0.81, bevel: 1.7 };

function cornersOf(radius: Radius): readonly [tl: number, tr: number, br: number, bl: number] {
  if (typeof radius === 'number') return [radius, radius, radius, radius];
  const [first, second, third = second, fourth = second] = radius;
  return radius.length === 2 ? [first, first, second, second] : [first, second, third, fourth];
}

export function cornerStyle(radius: Radius, corner: CornerStyle): ViewStyle {
  const like = (r: number) => r * ROUND_LIKE[corner];
  if (typeof radius === 'number') return { borderRadius: like(radius) };
  const [tl, tr, br, bl] = cornersOf(radius).map(like);
  return {
    borderTopLeftRadius: tl!,
    borderTopRightRadius: tr!,
    borderBottomLeftRadius: bl!,
    borderBottomRightRadius: br!,
  };
}

export const flat = (color: string): Layers => [{ paint: { type: 'solid', color: hexOf(color) } }];

export const hexOf = (color: string) =>
  `#${toRgba(color)
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

export interface PaintProps {
  body?: Layers | null | undefined;
  rim?: Layers | null | undefined;
  ring?: number | undefined;
  shadow?: readonly ResolvedDrop[] | null | undefined;
  boxes?: readonly ResolvedBox[] | null | undefined;
  radius?: Radius | undefined;
  ink?: string | undefined;
  corner?: CornerStyle | undefined;
}

interface Size {
  w: number;
  h: number;
}

export function Paint({
  body,
  rim,
  ring,
  shadow,
  boxes,
  radius = 0,
  ink: own,
  corner: shaped,
}: PaintProps): ReactElement {
  const theme = useTheme();
  const id = `tk${useId().replace(/\W/g, '')}`;
  const [size, setSize] = useState<Size | null>(null);
  const { inputs, forcedColors, wall } = theme;
  const ink = own ?? theme.ink;
  const width = ring ?? wall.ring;
  const corner = shaped ?? wall.corner;
  const [layers, edges] = [body ?? [], (width > 0 && rim) || []];
  const [solid, line] = [solidOf(layers, inputs, ink), solidOf(edges, inputs, ink)];
  const [tl, tr, br, bl] = cornersOf(radius);
  const simple = solid !== null && line !== null && (corner === 'round' || !(tl || tr || br || bl));
  const onLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    const { width: w, height: h } = nativeEvent.layout;
    setSize((now) => (now?.w === w && now.h === h ? now : { w, h }));
  };
  const shadows = [...boxShadow(boxes ?? [], inputs, ink), ...dropShadow(shadow ?? [], inputs, ink)].join(', ');
  const drawn = !simple && size !== null && size.w > 0 && size.h > 0;
  const base: StyleProp<ViewStyle> = [
    StyleSheet.absoluteFill,
    cornerStyle(radius, corner),
    { pointerEvents: 'none' },
    shadows ? { boxShadow: shadows } : null,
  ];
  if (forcedColors)
    return (
      <View
        style={[
          base,
          layers.length || edges.length
            ? { borderWidth: edges.length && width >= 3 ? 3 : 1, borderStyle: 'solid' }
            : null,
        ]}
      />
    );
  if (!drawn)
    return (
      <View
        {...(simple ? {} : { onLayout })}
        style={[
          base,
          { backgroundColor: solid ?? meanOf(layers, inputs, ink) },
          edges.length > 0 && line !== null && { borderWidth: width, borderColor: line, borderStyle: 'solid' },
        ]}
      />
    );
  const spec = { W: size.w, H: size.h, corner, r: { tl, tr, br, bl } };
  const shape = outline(spec);
  const frame = edges.length ? `${shape}${outline({ ...spec, inset: width })}` : '';
  const shared = { w: size.w, h: size.h, inputs, ink };
  return (
    <View onLayout={onLayout} style={base}>
      <Svg
        width={size.w + 2 * BLEED}
        height={size.h + 2 * BLEED}
        viewBox={`${-BLEED} ${-BLEED} ${size.w + 2 * BLEED} ${size.h + 2 * BLEED}`}
        style={{ position: 'absolute', top: -BLEED, left: -BLEED }}
        aria-hidden
      >
        <Fill layers={layers} id={`${id}b`} d={shape} {...shared} />
        <Fill layers={edges} id={`${id}r`} d={frame} {...shared} />
      </Svg>
    </View>
  );
}

export interface SurfaceProps extends ViewProps, PaintProps {}

export function Surface({
  body,
  rim,
  ring,
  shadow,
  boxes,
  radius,
  ink,
  corner,
  children,
  ...rest
}: SurfaceProps): ReactElement {
  return (
    <View {...rest}>
      <Paint {...{ body, rim, ring, shadow, boxes, radius, ink, corner }} />
      {children}
    </View>
  );
}

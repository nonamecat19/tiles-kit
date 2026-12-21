import { useId, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewProps, ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Inputs, ResolvedBox, ResolvedDrop, ResolvedLayer } from '@tile-kit/themes';
import { outline } from '../../geometry/index';
import type { CornerStyle } from '../../settings';
import { boxShadow, dropShadow, toRgba, toText } from '../theme/color';
import type { Layers } from '../theme/skin';
import { useTheme } from '../theme/theme';
import { brushOf, meanOf, regionOf, solidOf } from './brush';
import type { Brush } from './brush';

export type Radius = number | readonly [top: number, bottom: number];

const BLEED = 1;
const ROUND_LIKE: Record<CornerStyle, number> = { round: 1, squircle: 0.81, bevel: 1.7 };

export function cornerStyle(radius: Radius, corner: CornerStyle): ViewStyle {
  const like = (r: number) => r * ROUND_LIKE[corner];
  if (typeof radius === 'number') return { borderRadius: like(radius) };
  const [top, bottom] = [like(radius[0]), like(radius[1])];
  return {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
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

function stopsOf(stops: { at: number; color: string }[]) {
  return stops.map(({ at, color }, i) => {
    const [r, g, b, a] = toRgba(color);
    return <Stop key={i} offset={at} stopColor={toText([r, g, b, 1])} stopOpacity={a} />;
  });
}

function definition(brush: Brush, id: string) {
  if (brush.type === 'linear') {
    const { x1, y1, x2, y2 } = brush;
    return (
      <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
        {stopsOf(brush.stops)}
      </LinearGradient>
    );
  }
  if (brush.type !== 'radial') return null;
  const { cx, cy, r, stretch } = brush;
  return (
    <RadialGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      cx={cx}
      cy={cy}
      fx={cx}
      fy={cy}
      r={r}
      gradientTransform={`matrix(1 0 0 ${stretch} 0 ${cy * (1 - stretch)})`}
    >
      {stopsOf(brush.stops)}
    </RadialGradient>
  );
}

interface LayerProps {
  layer: ResolvedLayer;
  id: string;
  shape: string;
  size: Size;
  inputs: Inputs;
  ink: string;
}

function Layer({ layer, id, shape, size, inputs, ink }: LayerProps) {
  const region = regionOf(layer, size.w, size.h, inputs);
  const brush = brushOf(layer.paint, region?.w ?? size.w, region?.h ?? size.h, inputs, ink);
  if (brush.type === 'conic') {
    const move = region ? `translate(${region.x} ${region.y})` : '';
    return (
      <G clipPath={`url(#${id}-clip)`}>
        <Defs>
          <ClipPath id={`${id}-clip`}>
            <Path d={shape} clipRule="evenodd" />
          </ClipPath>
        </Defs>
        <G transform={move}>
          {brush.wedges.map(({ d, color }, i) => (
            <Path key={i} d={d} fill={color} />
          ))}
        </G>
      </G>
    );
  }
  const fill = brush.type === 'solid' ? brush.color : `url(#${id})`;
  if (!region)
    return (
      <>
        <Defs>{definition(brush, id)}</Defs>
        <Path d={shape} fill={fill} fillRule="evenodd" />
      </>
    );
  const { x, y, w, h, tiled } = region;
  if (w <= 0 || h <= 0) return null;
  if (tiled)
    return (
      <>
        <Defs>
          {definition(brush, id)}
          <Pattern
            id={`${id}-tile`}
            patternUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={w}
            height={h}
            patternTransform={`translate(${x} ${y})`}
          >
            <Rect width={w} height={h} fill={fill} />
          </Pattern>
        </Defs>
        <Path d={shape} fill={`url(#${id}-tile)`} fillRule="evenodd" />
      </>
    );
  return (
    <G clipPath={`url(#${id}-clip)`}>
      <Defs>
        {definition(brush, id)}
        <ClipPath id={`${id}-clip`}>
          <Path d={shape} clipRule="evenodd" />
        </ClipPath>
      </Defs>
      <G transform={`translate(${x} ${y})`}>
        <Rect width={w} height={h} fill={fill} />
      </G>
    </G>
  );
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
  const [top, bottom] = typeof radius === 'number' ? [radius, radius] : radius;
  const simple = solid !== null && line !== null && (corner === 'round' || (!top && !bottom));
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
  const spec = { W: size.w, H: size.h, corner, r: { tl: top, tr: top, br: bottom, bl: bottom } };
  const shape = outline(spec);
  const frame = edges.length ? `${shape}${outline({ ...spec, inset: width })}` : '';
  const paint = (list: Layers, d: string, name: string) =>
    list
      .map((layer, i) => (
        <Layer key={`${name}${i}`} id={`${id}${name}${i}`} {...{ layer, size, inputs, ink }} shape={d} />
      ))
      .reverse();
  return (
    <View onLayout={onLayout} style={base}>
      <Svg
        width={size.w + 2 * BLEED}
        height={size.h + 2 * BLEED}
        viewBox={`${-BLEED} ${-BLEED} ${size.w + 2 * BLEED} ${size.h + 2 * BLEED}`}
        style={{ position: 'absolute', top: -BLEED, left: -BLEED }}
        aria-hidden
      >
        {paint(layers, shape, 'b')}
        {paint(edges, frame, 'r')}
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

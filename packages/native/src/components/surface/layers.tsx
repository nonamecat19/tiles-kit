import type { ReactElement } from 'react';
import { ClipPath, Defs, G, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Inputs, ResolvedLayer } from '@tiles-kit/themes';
import { brushOf, regionOf } from './brush';
import type { Brush } from './brush';
import { toRgba, toText } from '../theme/color';
import type { Layers } from '../theme/skin';

export const NO_PATH = 'M0 0';

export type Pen = (path: Path | null) => (() => void) | void;

interface LayerProps {
  layer: ResolvedLayer;
  id: string;
  d?: string | undefined;
  pen?: Pen | undefined;
  w: number;
  h: number;
  inputs: Inputs;
  ink: string;
}

const stopsOf = (stops: { at: number; color: string }[]) =>
  stops.map(({ at, color }, i) => {
    const [r, g, b, a] = toRgba(color);
    return <Stop key={i} offset={at} stopColor={toText([r, g, b, 1])} stopOpacity={a} />;
  });

function gradientOf(brush: Brush, id: string): ReactElement | null {
  if (brush.type === 'linear') {
    const { x1, y1, x2, y2, stops } = brush;
    return (
      <LinearGradient id={id} gradientUnits="userSpaceOnUse" {...{ x1, y1, x2, y2 }}>
        {stopsOf(stops)}
      </LinearGradient>
    );
  }
  if (brush.type !== 'radial') return null;
  const { cx, cy, r, stretch, stops } = brush;
  const gradientTransform = `matrix(1 0 0 ${stretch} 0 ${cy * (1 - stretch)})`;
  return (
    <RadialGradient id={id} gradientUnits="userSpaceOnUse" {...{ cx, cy, r, gradientTransform }} fx={cx} fy={cy}>
      {stopsOf(stops)}
    </RadialGradient>
  );
}

function Layer({ layer, id, d: shape = NO_PATH, pen, w, h, inputs, ink }: LayerProps): ReactElement | null {
  const region = regionOf(layer, w, h, inputs);
  const brush = brushOf(layer.paint, region?.w ?? w, region?.h ?? h, inputs, ink);
  const fill = brush.type === 'solid' ? brush.color : `url(#${id})`;
  const whole = (paint: string) => <Path ref={pen} d={shape} fill={paint} fillRule="evenodd" />;
  if (region && (region.w <= 0 || region.h <= 0)) return null;
  if (!region && brush.type !== 'conic')
    return (
      <>
        <Defs>{gradientOf(brush, id)}</Defs>
        {whole(fill)}
      </>
    );
  const { x, y, tiled } = region ?? { x: 0, y: 0, tiled: false };
  if (region && tiled && brush.type !== 'conic')
    return (
      <>
        <Defs>
          {gradientOf(brush, id)}
          <Pattern
            id={`${id}-tile`}
            patternUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={region.w}
            height={region.h}
            patternTransform={`translate(${x} ${y})`}
          >
            <Rect width={region.w} height={region.h} fill={fill} />
          </Pattern>
        </Defs>
        {whole(`url(#${id}-tile)`)}
      </>
    );
  return (
    <>
      <Defs>
        {gradientOf(brush, id)}
        <ClipPath id={`${id}-clip`}>
          <Path ref={pen} d={shape} clipRule="evenodd" />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id}-clip)`}>
        <G transform={`translate(${x} ${y})`}>
          {brush.type === 'conic' ? (
            brush.wedges.map(({ d, color }, i) => <Path key={i} d={d} fill={color} />)
          ) : (
            <Rect width={region!.w} height={region!.h} fill={fill} />
          )}
        </G>
      </G>
    </>
  );
}

export interface FillProps extends Omit<LayerProps, 'layer'> {
  layers: Layers;
}

export const Fill = ({ layers, id, ...rest }: FillProps): ReactElement => (
  <>{layers.map((layer, i) => <Layer key={i} layer={layer} id={`${id}${i}`} {...rest} />).reverse()}</>
);

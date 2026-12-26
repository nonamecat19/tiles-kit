import { memo, useId, useLayoutEffect, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { meanOf } from '../surface/brush';
import { Fill, NO_PATH } from '../surface/layers';
import type { Pen } from '../surface/layers';
import { flat } from '../surface/paint';
import { toRgba } from '../theme/color';
import type { Layers, Skin } from '../theme/skin';
import { useTheme } from '../theme/theme';
import { webOnly } from '../web';
import { clip, trace } from './host';
import type { Marks } from './marks';
import { materialLook } from './material';
import type { Material } from './material';
import { bleedOf, shadowRings } from './shadow';
import type { ShadowRing } from './shadow';

const HAIR = 1;

export interface Outlines {
  readonly body: Pen;
  readonly ring: Pen;
  readonly clip: (host: unknown) => (() => void) | void;
  draw(path: string, ring: string, last: { path: string; ring: string } | null): void;
}

export function createOutlines(): Outlines {
  const pens = { body: new Set<unknown>(), ring: new Set<unknown>(), clip: new Set<unknown>() };
  const keep = (pen: Set<unknown>) => (host: unknown) => {
    if (host === null) return;
    pen.add(host);
    return () => pen.delete(host);
  };
  return {
    body: keep(pens.body) as Pen,
    ring: keep(pens.ring) as Pen,
    clip: keep(pens.clip) as Outlines['clip'],
    draw(path, ring, last) {
      if (last?.path !== path) {
        for (const pen of pens.body) trace(pen, path);
        for (const host of pens.clip) clip(host, path);
      }
      if (last?.ring !== ring) for (const pen of pens.ring) trace(pen, ring || NO_PATH);
    },
  };
}

interface BodyProps {
  skin: Skin;
  material: Material | undefined;
  alt: boolean;
}

export interface ShapeProps extends BodyProps {
  id: string;
  marks: Marks;
  repaint: () => void;
  outlines: Outlines;
  w: number;
  h: number;
  pressed: boolean;
  selected: boolean;
  marked: boolean;
}

const never = () => () => {};

function useMarks<T>(marks: Marks, isWatched: boolean, read: () => T): T | null {
  const now = () => (isWatched ? read() : null);
  return useSyncExternalStore(isWatched ? marks.subscribe : never, now, now);
}

const bodyOf = ({ skin, material, alt }: BodyProps): Layers =>
  material ? materialLook(material, skin.ink).body : (alt && skin.bodyAlt) || skin.conic || skin.body;

function useStrength(body: Layers, ink: string): number {
  const { inputs } = useTheme();
  return body.length ? toRgba(meanOf(body, inputs, ink))[3] : 0;
}

function useLook(props: ShapeProps) {
  const { id, marks, skin, material, pressed, selected, marked } = props;
  const { page, inputs, forcedColors } = useTheme();
  const { ink, moving } = skin;
  const own = material && materialLook(material, ink);
  const changes = moving.shadow !== null || (!own && (moving.body !== null || moving.rim !== null));
  const mark = useMarks(marks, changes && !forcedColors, () => marks.of(id));
  const travels = mark === 'moving' && !own;
  const body = (travels && moving.body) || bodyOf(props);
  const rim = own?.rim ?? ((travels && moving.rim) || skin.rim);
  const line = selected ? page.pick : marked ? ink : null;
  const shadow = pressed ? skin.press.shadow : (mark && moving.shadow) || skin.shadow;
  const strength = useStrength(body, ink);
  return {
    mark,
    body,
    rim: line ? flat(line) : rim,
    behind: own?.behind ?? null,
    shadows: forcedColors ? [] : shadowRings(shadow, inputs, ink, strength),
    ink,
    inputs,
    forcedColors,
  };
}

interface RingsProps {
  rings: readonly ShadowRing[];
  pen: Pen;
}

const Rings = ({ rings, pen }: RingsProps) =>
  rings.map(({ dx, dy, width, color, opacity }, i) => (
    <Path
      key={i}
      ref={pen}
      d={NO_PATH}
      transform={`translate(${dx} ${dy})`}
      fill={color}
      stroke={width ? color : 'none'}
      strokeWidth={width}
      strokeLinejoin="round"
      opacity={opacity}
    />
  ));

const SPACE = { position: 'absolute', pointerEvents: 'none' } as const;
const around = (bleed: number) => [SPACE, { top: -bleed, bottom: -bleed, left: -bleed, right: -bleed }];

export const Shape = memo(function Shape(props: ShapeProps) {
  const { outlines, repaint, w, h } = props;
  const id = `tk${useId().replace(/\W/g, '')}`;
  const { mark, body, rim, behind, shadows, ink, inputs, forcedColors } = useLook(props);
  useLayoutEffect(repaint, [repaint, mark]);
  const bleed = Math.ceil(bleedOf(shadows)) + HAIR;
  const shared = { w, h, inputs, ink };
  return (
    <>
      {behind && (
        <View
          ref={outlines.clip}
          style={[StyleSheet.absoluteFill, webOnly({ backdropFilter: behind, WebkitBackdropFilter: behind })]}
        />
      )}
      <View style={around(bleed)}>
        <Svg width="100%" height="100%" aria-hidden>
          <G transform={`translate(${bleed} ${bleed})`}>
            <Rings rings={shadows} pen={outlines.body} />
            {forcedColors ? (
              <>
                <Path ref={outlines.body} d={NO_PATH} fill="Canvas" />
                <Path ref={outlines.ring} d={NO_PATH} fill="CanvasText" fillRule="evenodd" />
              </>
            ) : (
              <>
                <Fill layers={body} id={`${id}b`} pen={outlines.body} {...shared} />
                <Fill layers={rim} id={`${id}r`} pen={outlines.ring} {...shared} />
              </>
            )}
          </G>
        </Svg>
      </View>
    </>
  );
});

export interface ShadeProps extends BodyProps {
  marks: Marks;
  repaint: () => void;
  outlines: Outlines;
}

export const Shade = memo(function Shade({ marks, repaint, outlines, ...rest }: ShadeProps) {
  const { page, inputs } = useTheme();
  const { shadow, moving } = page;
  const isMoving = useMarks(marks, moving.shadow !== null, () => marks.moving) ?? false;
  const strength = useStrength(bodyOf(rest), rest.skin.ink);
  const rings = shadowRings((isMoving && moving.shadow) || shadow, inputs, page.ink, strength);
  useLayoutEffect(repaint, [repaint, isMoving]);
  const bleed = Math.ceil(bleedOf(rings)) + HAIR;
  return (
    <View style={around(bleed)}>
      <Svg width="100%" height="100%" aria-hidden>
        <G transform={`translate(${bleed} ${bleed})`}>
          <Rings rings={rings} pen={outlines.body} />
        </G>
      </Svg>
    </View>
  );
});

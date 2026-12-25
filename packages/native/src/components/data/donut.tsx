import { useId, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';
import type { HostInstance, ViewProps } from 'react-native';
import Svg, { Circle, Defs, Path } from 'react-native-svg';
import { Pressable } from '../controls/pressable';
import { controlRadius } from '../controls/button';
import { meanOf, solidOf } from '../surface/brush';
import { Paint, flat } from '../surface/paint';
import { Text } from '../text/text';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { Words, textOf } from '../text/words';
import { useTheme } from '../theme/theme';
import type { ThemeState } from '../theme/theme';
import { useRoving } from '../pickers/roving';
import type { KeyPress } from '../pickers/roving';
import { isRtl, onWeb, webOnly } from '../web';
import { SlicePattern, SliceShape } from './pattern';
import type { SliceInk } from './pattern';
import { TURN, slicePath, slicesOf } from './slices';
import type { DonutFormat, DonutItem, Slice } from './slices';

export interface DonutCenter {
  value?: string | undefined;
  label?: string | undefined;
}

export interface DonutProps<T extends DonutItem = DonutItem> extends Omit<ViewProps, 'children'> {
  data: readonly T[];
  label?: string | undefined;
  caption?: ReactNode;
  look?: 'ring' | 'pie' | undefined;
  scale?: Scale | undefined;
  format?: DonutFormat | undefined;
  locale?: string | undefined;
  empty?: string | undefined;
  center?: DonutCenter | null | undefined;
  legend?: boolean | undefined;
  selected?: number | null | undefined;
  onSelect?: ((item: T, index: number) => void) | undefined;
}

const SIZES: Readonly<Record<Scale, number>> = { s: 136, m: 200, l: 280 };
const LINE = 0.009;
const THICK = 0.022;
const FULL = 160;
const SWATCH = 20;
const SPOT = 44;

function inkOf(theme: ThemeState, item: DonutItem, slot: number): SliceInk {
  const { forcedColors, inputs, tones, skin } = theme;
  if (forcedColors) return { ink: 'CanvasText', body: item.tone || slot ? 'Canvas' : 'Highlight', slot };
  if (!item.tone) return { ink: theme.ink, body: slot ? null : skin.hot, slot };
  const { ink, body } = tones[item.tone];
  return { ink, body: solidOf(body, inputs, ink) ?? meanOf(body, inputs, ink), slot };
}

const lineOf = (size: number, chosen: boolean) =>
  size * (chosen ? THICK : LINE) * Math.min(2, Math.max(1, FULL / size));

const middleOf = ({ from, to }: Slice, size: number, reach: number) => {
  const angle = ((from + to) / 2) * TURN;
  return [size / 2 + reach * size * Math.sin(angle), size / 2 - reach * size * Math.cos(angle)] as const;
};

interface DiscProps {
  id: string;
  size: number;
  pie: boolean;
  slices: readonly Slice[];
  inks: readonly SliceInk[];
  edge: string;
  active: number;
  selected: number | null | undefined;
  onHover: ((index: number) => void) | undefined;
  onPick: ((index: number) => void) | undefined;
}

function Disc({ id, size, pie, slices, inks, edge, active, selected, onHover, onPick }: DiscProps) {
  const line = (index: number) => lineOf(size, index === selected);
  const d = slices.map((slice, i) => slicePath(size, slice, { pie, lift: i === active, line: line(i) }));
  const isEmpty = d.every((path) => !path);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <Defs>
        {inks.map((ink, i) => (d[i] ? <SlicePattern key={i} id={`${id}s${i}`} ink={ink.ink} slot={ink.slot} /> : null))}
      </Defs>
      {isEmpty && (
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={size * 0.47}
          fill="none"
          stroke={edge}
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
      )}
      {d.map((path, i) =>
        path ? <SliceShape key={i} id={`${id}s${i}`} d={path} edge={edge} line={line(i)} {...inks[i]!} /> : null,
      )}
      {onPick &&
        d.map((path, i) =>
          path ? (
            <Path
              key={i}
              d={path}
              fill={edge}
              fillOpacity={0}
              fillRule="evenodd"
              onPress={onWeb ? (null as never) : () => onPick(i)}
              {...webOnly({
                'data-slice': i,
                onClick: () => onPick(i),
                onMouseEnter: () => onHover?.(i),
                onMouseLeave: () => onHover?.(-1),
                style: { cursor: 'pointer', outline: 'none' },
              })}
            />
          ) : null,
        )}
    </Svg>
  );
}

function Swatch({
  id,
  ink,
  edge,
  chosen,
  shown,
}: Record<'id' | 'edge', string> & {
  ink: SliceInk;
  chosen: boolean;
  shown: boolean;
}) {
  const line = chosen ? 3 : 1.5;
  const [from, side, r] = [line / 2, SWATCH - line, 4];
  const d = `M${from + r} ${from}h${side - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${side - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - side}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - side}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
  return (
    <Svg width={SWATCH} height={SWATCH} viewBox={`0 0 ${SWATCH} ${SWATCH}`} style={{ flexShrink: 0 }} aria-hidden>
      {shown ? (
        <>
          <Defs>
            <SlicePattern id={id} ink={ink.ink} slot={ink.slot} />
          </Defs>
          <SliceShape id={id} d={d} edge={edge} line={line} {...ink} />
        </>
      ) : (
        <Path d={d} fill="none" stroke={edge} strokeWidth={line} strokeDasharray="3 2" />
      )}
    </Svg>
  );
}

function Tip({
  at: [x, y],
  room,
  slice,
  label,
}: {
  at: readonly [number, number];
  room: readonly [from: number, to: number];
  slice: Slice;
  label: string;
}) {
  const { ink, skin, inner } = useTheme();
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [w, h] = [box?.w ?? 0, box?.h ?? 0];
  const left = Math.max(room[0], Math.min(room[1] - w, x - w / 2));
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ nativeEvent: { layout } }) => setBox({ w: layout.width, h: layout.height })}
      style={{
        position: 'absolute',
        left,
        top: y - h / 2,
        maxWidth: Math.min(240, room[1] - room[0]),
        paddingHorizontal: 10,
        paddingVertical: 4,
        opacity: box ? 1 : 0,
        pointerEvents: 'none',
      }}
    >
      <Paint body={flat(ink)} radius={Math.min(8, controlRadius(skin, inner))} />
      <Text scale="s" align="center" style={{ color: skin.button.on }}>
        {label} <Text weight={700}>{[slice.text, slice.percent].filter(Boolean).join(' · ')}</Text>
      </Text>
    </View>
  );
}

function Center({ value, label, size, grown }: DonutCenter & { size: number; grown: number }) {
  const { size: font } = useTheme();
  const fit = Math.min(size * 0.15, (size * 0.78) / Math.max(1, [...(value ?? '')].length));
  const large = Math.max(font * 0.8, fit) / grown;
  return (
    <View
      style={{
        position: 'absolute',
        top: size * 0.24,
        left: size * 0.24,
        width: size * 0.52,
        height: size * 0.52,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        pointerEvents: 'none',
      }}
    >
      {value ? (
        <Text num numberOfLines={1} align="center" style={{ fontSize: large, lineHeight: large * 1.15 }}>
          {value}
        </Text>
      ) : null}
      {label ? (
        <Text muted scale="s" numberOfLines={1} align="center">
          {label}
        </Text>
      ) : null}
    </View>
  );
}

export function Donut<T extends DonutItem = DonutItem>(props: DonutProps<T>): ReactElement {
  const {
    data,
    caption,
    label = textOf(caption) || undefined,
    look = 'ring',
    scale = 'm',
    format,
    locale,
    empty = 'No data',
    style,
    ...others
  } = props;
  const { center, legend = true, selected, onSelect, onLayout, ...rest } = others;
  const theme = useTheme();
  const id = `tk${useId().replace(/\W/g, '')}`;
  const [width, setWidth] = useState(0);
  const [hovered, setHovered] = useState(-1);
  const [focused, setFocused] = useState(-1);
  const [current, setCurrent] = useState(0);
  const box = useRef<HostInstance>(null);
  const pie = look === 'pie';
  const grown = Math.max(1, useWindowDimensions().fontScale);
  const most = SIZES[scale] * grown;
  const size = width ? Math.min(most, width) : most;
  const slices = slicesOf(data, { format, locale, empty });
  const inks = data.map((item, i) => inkOf(theme, item, slices[i]!.slot));
  const edge = theme.forcedColors ? 'CanvasText' : theme.ink;
  const isEmpty = slices.every(({ from, to }) => to <= from);
  const active = hovered >= 0 ? hovered : focused;
  const shown = active >= 0 && active < data.length ? slices[active] : undefined;
  const reach = pie ? 0.3 : 0.38;
  const side = Math.max(0, (width - size) / 2);
  const font = theme.size * SCALES.s;
  const pick = (index: number) => {
    if (!legend && !onWeb) setHovered((now) => (now === index && !onSelect ? -1 : index));
    onSelect?.(data[index]!, index);
  };
  const inside = isEmpty ? { label: empty } : pie ? null : center;
  const middle = isEmpty ? '' : [inside?.value, inside?.label].filter(Boolean).join(' ');
  const loose = slices.filter(({ from, to }) => to <= from).map(({ name }) => name);
  const summary = [label, middle, ...loose].filter(Boolean).join('. ');
  const group = !legend && !isEmpty;
  const stops = slices.flatMap(({ from, to }, i) => (legend || to > from ? [i] : []));
  const stop = stops.includes(current) ? current : stops[0];
  const roving = useRoving(() => String(current));
  const onKey = (event: KeyPress) => {
    if (event.key === 'Escape') {
      setHovered(-1);
      setFocused(-1);
      return;
    }
    const at = stops.indexOf(focused >= 0 ? focused : current);
    if (at < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const turn = isRtl(box.current) ? -1 : 1;
    const to = {
      ArrowUp: at - 1,
      ArrowDown: at + 1,
      ArrowLeft: at - turn,
      ArrowRight: at + turn,
      Home: 0,
      End: stops.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    roving.aim();
    setCurrent(stops[Math.min(stops.length - 1, Math.max(0, to))]!);
  };
  const press = (index: number) => ({
    'aria-label': slices[index]!.name,
    pressed: selected === undefined || !onSelect ? undefined : index === selected,
    onPress: () => pick(index),
    ref: roving.ref(String(index)),
    ...webOnly({ tabIndex: index === stop ? 0 : -1 }),
    onFocus: () => {
      setCurrent(index);
      setFocused(index);
    },
    onBlur: () => setFocused(-1),
  });
  const drawn = (
    <View
      ref={box as never}
      {...rest}
      {...webOnly({ onKeyDown: onKey })}
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
        onLayout?.(event);
      }}
      style={[
        {
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          columnGap: 24,
          rowGap: 16,
          alignSelf: 'stretch',
          minWidth: 0,
        },
        style,
      ]}
    >
      <View
        {...(group
          ? { role: 'group', 'aria-label': summary }
          : legend
            ? {}
            : { role: 'img', accessible: true, 'aria-label': data.length ? summary : `${label ?? ''}. ${empty}` })}
        style={{ width: size, height: size, flexShrink: 0, direction: 'ltr' }}
      >
        <Disc
          {...{ id, size, pie, slices, inks, edge, active, selected }}
          onHover={onSelect || !legend ? setHovered : undefined}
          onPick={onSelect || !legend ? pick : undefined}
        />
        {inside && <Center {...inside} {...{ size, grown }} />}
        {group &&
          slices.map((slice, i) => {
            if (slice.to <= slice.from) return null;
            const [x, y] = middleOf(slice, size, reach);
            return (
              <Pressable
                key={i}
                {...press(i)}
                layer={false}
                sink={0}
                radius={SPOT / 2}
                style={{
                  position: 'absolute',
                  left: x - SPOT / 2,
                  top: y - SPOT / 2,
                  width: SPOT,
                  height: SPOT,
                  pointerEvents: 'none',
                }}
              />
            );
          })}
        {!legend && shown && (
          <Tip
            at={middleOf(shown, size, reach)}
            room={[-side, size + side]}
            slice={shown}
            label={data[active]!.label}
          />
        )}
      </View>
      {legend && data.length > 0 && (
        <View
          role="list"
          aria-label={label}
          style={{ flexGrow: 1, flexShrink: 1, flexBasis: font * 14, minWidth: 0, maxWidth: font * 30 }}
        >
          {slices.map((slice, i) => {
            const chosen = i === selected;
            const weight = chosen ? 700 : undefined;
            const line = (
              <>
                <Swatch id={`${id}k${i}`} ink={inks[i]!} edge={edge} chosen={chosen} shown={slice.to > slice.from} />
                <Text scale="s" weight={weight} style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
                  {data[i]!.label}
                </Text>
                <Text scale="s" weight={weight} style={{ fontVariant: ['tabular-nums'], flexShrink: 0 }}>
                  {slice.text}
                </Text>
                <Text
                  scale="s"
                  weight={weight}
                  align="end"
                  style={{ fontVariant: ['tabular-nums'], flexShrink: 0, minWidth: font * 2.9 }}
                >
                  {slice.percent}
                </Text>
              </>
            );
            const row = {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingHorizontal: 6,
              paddingVertical: 3,
              minHeight: onSelect ? 44 : 28,
            } as const;
            return (
              <View
                key={i}
                role="listitem"
                {...(onSelect
                  ? {}
                  : {
                      ...webOnly({ 'aria-current': chosen || undefined }),
                      ...(onWeb ? {} : { accessible: true, 'aria-label': slice.name, 'aria-selected': chosen }),
                    })}
              >
                {onSelect ? (
                  <Pressable
                    {...press(i)}
                    onHoverIn={() => setHovered(i)}
                    onHoverOut={() => setHovered(-1)}
                    radius={Math.min(8, controlRadius(theme.skin, theme.inner))}
                    style={row}
                  >
                    {line}
                  </Pressable>
                ) : (
                  <View style={row}>{line}</View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
  if (caption == null) return drawn;
  return (
    <View style={{ alignSelf: 'stretch', minWidth: 0, gap: 10 }}>
      <Words {...webOnly({ 'aria-hidden': true })} style={{ fontSize: font * 1.02, lineHeight: font * 1.3 }}>
        {caption}
      </Words>
      {drawn}
    </View>
  );
}

import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, View, useWindowDimensions } from 'react-native';
import type { HostInstance, ViewProps, ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { controlRadius } from '../controls/button';
import { Pressable, isKeyboardFocus } from '../controls/pressable';
import { InRow } from '../layout/axis';
import { useBackward, useRoving } from '../pickers/roving';
import type { KeyPress } from '../pickers/roving';
import { Paint, flat } from '../surface/paint';
import { Text } from '../text/text';
import type { TextProps } from '../text/text';
import type { Scale } from '../text/type';
import { Words, textOf } from '../text/words';
import { fade } from '../theme/color';
import { useTheme } from '../theme/theme';
import { byTouch, isRtl, onWeb, takeEscape, webOnly } from '../web';
import { fitColumns, isNumber, scaleOf, startOf, writerOf } from './scale';
import type { BarSpan, BarsFormat, BarsHighlight, BarsItem, BarsLabels, BarsMark, BarsScale } from './scale';

export interface BarsProps<T extends BarsItem = BarsItem> extends Omit<ViewProps, 'children'> {
  data: readonly T[];
  label?: ReactNode;
  look?: 'columns' | 'rows' | undefined;
  scale?: Scale | undefined;
  format?: BarsFormat | undefined;
  short?: BarsFormat | null | undefined;
  labels?: BarsLabels | undefined;
  min?: number | undefined;
  max?: number | undefined;
  highlight?: BarsHighlight | undefined;
  grid?: boolean | undefined;
  mark?: BarsMark | null | undefined;
  empty?: string | undefined;
  locale?: string | undefined;
  onSelect?: ((item: T, index: number) => void) | undefined;
}

const HEIGHTS: Readonly<Record<Scale, number>> = { s: 160, m: 240, l: 360 };
const WIDEST = 64;
const LEAST = 3;
const THICKEST = 28;
const SMALL = 0.84;
const TINY = 0.78;
const LINE = 1.25;
const STAGGER = 40;

function useGrowth(length: number, wait: number) {
  const { reducedMotion } = useTheme();
  const [value] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const before = useRef(0);
  useLayoutEffect(() => {
    const from = before.current;
    before.current = length;
    if (reducedMotion || length === 0) {
      value.setValue(1);
      return;
    }
    if (from === length) return;
    value.setValue(from / length);
    let isDone = false;
    const move = Animated.spring(value, {
      toValue: 1,
      delay: from === 0 ? wait : 0,
      bounciness: 0,
      speed: 14,
      useNativeDriver: !onWeb,
    });
    move.start(({ finished }) => {
      isDone = finished;
    });
    return () => {
      move.stop();
      if (!isDone) before.current = from;
    };
  }, [value, length, wait, reducedMotion]);
  return value;
}

interface BarProps {
  length: number;
  isHot: boolean;
  isNegative: boolean;
  isRow: boolean;
  backward: boolean;
  wait: number;
  style: ViewStyle;
}

function Bar({ length, isHot, isNegative, isRow, backward, wait, style }: BarProps) {
  const { skin, ink, forcedColors } = useTheme();
  const { bar } = skin.controls;
  const growth = useGrowth(isNegative ? -length : length, wait);
  const r = Math.min(bar.r, 32, length);
  const toRight = isNegative === backward;
  const radius = isRow
    ? toRight
      ? ([0, r, r, 0] as const)
      : ([r, 0, 0, r] as const)
    : isNegative
      ? ([0, r] as const)
      : ([r, 0] as const);
  const base = isRow ? (toRight ? 'left' : 'right') : isNegative ? 'top' : 'bottom';
  return (
    <Animated.View
      style={[
        { position: 'absolute', pointerEvents: 'none', transformOrigin: base },
        style,
        { transform: [isRow ? { scaleX: growth } : { scaleY: growth }] },
      ]}
    >
      <Paint
        body={isHot ? (bar.hot.length ? bar.hot : flat(skin.hot)) : bar.fill}
        rim={flat(isHot ? ink : fade(ink, 0.8))}
        ring={isHot ? (forcedColors ? 3 : 2) : 1.5}
        boxes={bar.shadow}
        radius={radius}
        ink={ink}
      />
    </Animated.View>
  );
}

interface FloatingProps extends ViewProps {
  middle: number;
  room: number;
}

function Floating({ middle, room, style, children, ...rest }: FloatingProps) {
  const [width, setWidth] = useState<number | null>(null);
  return (
    <View
      {...rest}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[
        { position: 'absolute', maxWidth: room, pointerEvents: 'none' },
        style,
        { start: startOf(middle, width ?? 0, room), opacity: width === null ? 0 : 1 },
      ]}
    >
      {children}
    </View>
  );
}

interface LabelProps extends TextProps {
  factor?: number;
}

function Label({ factor = SMALL, style, ...rest }: LabelProps) {
  const { size } = useTheme();
  const font = size * factor;
  return (
    <Text
      numberOfLines={1}
      {...rest}
      style={[{ fontSize: font, lineHeight: font * LINE, fontVariant: ['tabular-nums'] }, style]}
    />
  );
}

function Plate() {
  const { skin } = useTheme();
  return skin.plate && <Paint body={skin.plate} radius={2} />;
}

function Tip({ name, words }: { name: string | null; words: string }) {
  const { ink, skin, inner, size } = useTheme();
  return (
    <View style={{ paddingHorizontal: size * 0.5, paddingVertical: size * 0.16 }}>
      <Paint body={flat(ink)} radius={Math.min(8, controlRadius(skin, inner))} />
      <Label style={{ color: skin.button.on }}>
        {name !== null && `${name} `}
        <Text weight={700}>{words}</Text>
      </Label>
    </View>
  );
}

interface RulerProps {
  sizes: ReadonlyMap<string, number>;
  texts: readonly string[];
  onSize: (text: string, width: number) => void;
}

function Ruler({ texts, sizes, onSize }: RulerProps) {
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        top: 0,
        width: 1,
        height: 1,
        overflow: 'hidden',
        opacity: 0,
        pointerEvents: 'none',
      }}
    >
      <View style={{ width: 4000 }}>
        {[...new Set(texts)].map((text) => (
          <View
            key={text}
            style={{ position: 'absolute' }}
            onLayout={({ nativeEvent: { layout } }) => {
              const width = Math.ceil(layout.width);
              if (sizes.get(text) !== width) onSize(text, width);
            }}
          >
            <Label weight={700}>{text}</Label>
          </View>
        ))}
      </View>
    </View>
  );
}

function Dashes({ length, isRow }: { length: number; isRow: boolean }) {
  const { ink } = useTheme();
  const [width, height] = isRow ? [length, 2] : [2, length];
  return (
    <Svg {...{ width, height }} aria-hidden>
      <Line
        x1={isRow ? 0 : 1}
        y1={isRow ? 1 : 0}
        x2={isRow ? length : 1}
        y2={isRow ? 1 : length}
        stroke={ink}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
    </Svg>
  );
}

interface Row {
  name: string;
  words: string;
  short: string;
  span: BarSpan | null;
  isHot: boolean;
}

interface PlotProps {
  rows: readonly Row[];
  scale: BarsScale;
  axis: (value: number) => string;
  mark: BarsMark | null;
  mode: BarsLabels;
  empty: string;
  width: number;
  height: number;
  active: number;
  backward: boolean;
  canPick: boolean;
  widthOf: (text: string) => number;
  stop: (index: number, style: ViewStyle, children: ReactNode) => ReactElement;
}

const MARK = { zIndex: 1, pointerEvents: 'none' } as const;
const waitOf = (index: number, count: number) => index * Math.min(STAGGER, 240 / Math.max(1, count));
const weightOf = (isHot: boolean) => (isHot ? 700 : undefined);

function Columns(props: PlotProps) {
  const { rows, scale, axis, mark, mode, empty, width, height: whole, active, backward, widthOf, stop } = props;
  const { ink, size } = useTheme();
  const { fontScale } = useWindowDimensions();
  const em = size * fontScale;
  const above = em * 1.75;
  const down = scale.spans.some((span) => span?.isNegative) ? em * 1.6 : 6;
  const strip = rows.length ? down + em * SMALL * LINE : 0;
  const height = Math.max(40, whole - above - strip);
  const tiny = em * TINY * LINE;
  const texts = scale.ticks.map(({ value }) => axis(value));
  const sideTexts = mark ? [mark.label, axis(mark.value)] : [];
  const tinyWidth = (text: string) => (widthOf(text) * TINY) / SMALL;
  const gutter = texts.length ? Math.max(...texts.map(tinyWidth)) + 8 : 0;
  const side = sideTexts.length ? Math.min(width * 0.35, Math.max(...sideTexts.map(tinyWidth)) + 8) : 0;
  const room = Math.max(0, width - gutter - side);
  const count = Math.max(1, rows.length);
  const gap = Math.min(12, (room / count) * 0.22);
  const step = (room + gap) / count;
  const middleOf = (index: number) => (index + 0.5) * step - gap / 2;
  const fit = fitColumns({
    names: rows.map(({ name }) => widthOf(name)),
    values: rows.map(({ short }) => widthOf(short)),
    known: rows.map(({ span }) => span !== null),
    step: step - gap,
    room,
    mode,
    top: scale.top,
    hot: scale.hot,
  });
  const lineAt = (at: number) => above + (1 - at) * height;
  const endOf = (span: BarSpan | null, text: number): number =>
    span?.isNegative ? lineAt(span.from) + 3 : lineAt(span?.to ?? scale.zero) - 3 - text;
  const shown = rows[active];
  return (
    <View style={{ height: whole }}>
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ pointerEvents: 'none' }}>
        {scale.ticks.map(({ value, at }) => (
          <View key={value}>
            <View
              style={{
                position: 'absolute',
                start: gutter,
                end: side,
                top: lineAt(at),
                height: 1,
                backgroundColor: fade(ink, 0.22),
              }}
            />
            <View style={{ position: 'absolute', start: 0, width: gutter - 8, top: lineAt(at) - tiny / 2 }}>
              <Label factor={TINY} muted align="end">
                {axis(value)}
              </Label>
            </View>
          </View>
        ))}
      </View>
      <View style={{ position: 'absolute', start: gutter, width: room, top: 0, bottom: 0 }}>
        {rows.map(({ name, span, isHot }, i) => {
          const wide = Math.min(WIDEST, step - gap);
          const length = span ? Math.max(LEAST, (span.to - span.from) * height) : 0;
          const inset = (step - gap - wide) / 2;
          return stop(
            i,
            { position: 'absolute', start: i * step, width: step - gap, top: 0, bottom: 0 },
            <>
              {i === active && (
                <View
                  style={{
                    position: 'absolute',
                    start: 0,
                    end: 0,
                    top: above,
                    height,
                    borderRadius: 6,
                    backgroundColor: ink,
                    opacity: 0.1,
                  }}
                />
              )}
              {span ? (
                <Bar
                  {...{ length, isHot, backward }}
                  isNegative={span.isNegative}
                  isRow={false}
                  wait={waitOf(i, count)}
                  style={{
                    start: inset,
                    width: wide,
                    height: length,
                    top: span.isNegative ? lineAt(scale.zero) : lineAt(scale.zero) - length,
                  }}
                />
              ) : (
                <View style={{ position: 'absolute', start: 0, end: 0, top: endOf(null, em * SMALL * LINE) }}>
                  <Label align="center">–</Label>
                </View>
              )}
              {fit.every === 1 && (
                <View style={{ position: 'absolute', start: 0, end: 0, top: above + height + down }}>
                  <Plate />
                  <Label muted={!isHot} weight={weightOf(isHot)} align="center">
                    {name}
                  </Label>
                </View>
              )}
            </>,
          );
        })}
        <View
          style={{
            position: 'absolute',
            start: 0,
            end: 0,
            top: lineAt(scale.zero) - 0.75,
            height: 1.5,
            backgroundColor: fade(ink, 0.8),
            pointerEvents: 'none',
          }}
        />
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, pointerEvents: 'none' }}
        >
          {rows.map(({ name, short, span, isHot }, i) => (
            <View key={i}>
              {fit.every > 1 && fit.names[i] && (
                <Floating middle={middleOf(i)} room={room} style={{ top: above + height + down }}>
                  <Plate />
                  <Label muted={!isHot} weight={weightOf(isHot)}>
                    {name}
                  </Label>
                </Floating>
              )}
              {fit.values[i] && i !== active && (
                <Floating middle={middleOf(i)} room={room} style={{ top: endOf(span, em * SMALL * LINE) }}>
                  <Plate />
                  <Label weight={weightOf(isHot)}>{short}</Label>
                </Floating>
              )}
            </View>
          ))}
          {shown && (
            <Floating
              middle={middleOf(active)}
              room={room}
              style={{
                zIndex: 2,
                top: Math.max(0, endOf(shown.span, em * (SMALL * LINE) + size * 0.32) - 1),
              }}
            >
              <Tip name={fit.cut[active] ? shown.name : null} words={shown.words} />
            </Floating>
          )}
          {!rows.length && (
            <Floating middle={room / 2} room={room} style={{ top: above + height / 2 - em * 0.6 }}>
              <Label muted>{empty}</Label>
            </Floating>
          )}
        </View>
      </View>
      {mark && scale.mark !== null && (
        <>
          <View style={[{ position: 'absolute', start: gutter, top: lineAt(scale.mark) - 1 }, MARK]}>
            <Dashes length={room} isRow />
          </View>
          <View
            role="listitem"
            accessible
            aria-label={onWeb ? undefined : sideTexts.join(' ')}
            style={{
              position: 'absolute',
              end: 0,
              width: side - 8,
              top: Math.max(0, Math.min(whole - 2 * tiny, lineAt(scale.mark) - tiny)),
            }}
          >
            {sideTexts.map((text, i) => (
              <Label key={i} factor={TINY}>
                {text}
              </Label>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

function Lines(props: PlotProps) {
  const { rows, scale, axis, mark, mode, empty, width, active, backward, canPick, widthOf, stop } = props;
  const { ink, size } = useTheme();
  const { fontScale } = useWindowDimensions();
  const em = size * fontScale;
  const high = Math.max(canPick ? 38 : 24, em * SMALL * LINE + size * 0.32);
  const tiny = em * TINY * LINE;
  const lead = Math.min(width * 0.45, Math.max(0, ...rows.map(({ name }) => widthOf(name))) + 1);
  const shows = (i: number) => mode === 'all' || (mode === 'key' && (i === scale.top || i === scale.hot));
  const trail = Math.max(0, ...rows.map(({ short }, i) => (shows(i) ? widthOf(short) : 0))) + size * 0.6;
  const room = Math.max(0, width - lead - trail - 20);
  const before = mark ? tiny * 2 + 4 : 0;
  const all = rows.length * (high + 6) - 6;
  const topOf = (index: number) => before + index * (high + 6);
  const thick = Math.min(THICKEST, high);
  const shown = rows[active];
  if (!rows.length) return <Label muted>{empty}</Label>;
  return (
    <View style={{ height: before + all + (scale.ticks.length ? tiny + 6 : 0) }}>
      <View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', start: lead + 10, width: room, top: before, bottom: 0, pointerEvents: 'none' }}
      >
        {scale.ticks.map(({ value, at }) => (
          <View key={value}>
            <View
              style={{
                position: 'absolute',
                start: at * room,
                width: 1,
                height: all,
                backgroundColor: fade(ink, 0.22),
              }}
            />
            <Floating middle={at * room} room={room} style={{ top: all + 6 }}>
              <Label factor={TINY} muted>
                {axis(value)}
              </Label>
            </Floating>
          </View>
        ))}
      </View>
      {rows.map(({ name, short, span, isHot }, i) => {
        const length = span ? Math.max(LEAST, (span.to - span.from) * room) : 0;
        const from = lead + 10 + scale.zero * room;
        return stop(
          i,
          { position: 'absolute', start: 0, end: 0, top: topOf(i), height: high, justifyContent: 'center' },
          <>
            {i === active && (
              <View
                style={{
                  position: 'absolute',
                  start: lead + 10,
                  width: room,
                  height: high,
                  borderRadius: 6,
                  backgroundColor: ink,
                  opacity: 0.1,
                }}
              />
            )}
            <View style={{ width: lead }}>
              <Plate />
              <Label muted={!isHot} weight={weightOf(isHot)}>
                {name}
              </Label>
            </View>
            {span ? (
              <Bar
                {...{ length, isHot, backward }}
                isNegative={span.isNegative}
                isRow
                wait={waitOf(i, rows.length)}
                style={{
                  start: span.isNegative ? from - length : from,
                  width: length,
                  height: thick,
                  top: (high - thick) / 2,
                }}
              />
            ) : (
              <View style={{ position: 'absolute', start: from + 6 }}>
                <Label>–</Label>
              </View>
            )}
            {shows(i) && i !== active && (
              <View style={{ position: 'absolute', end: size * 0.5 }}>
                <Plate />
                <Label weight={weightOf(isHot)}>{short}</Label>
              </View>
            )}
          </>,
        );
      })}
      <View
        style={{
          position: 'absolute',
          start: lead + 10 + scale.zero * room - 0.75,
          top: before,
          width: 1.5,
          height: all,
          backgroundColor: fade(ink, 0.8),
          pointerEvents: 'none',
        }}
      />
      {shown && (
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            zIndex: 2,
            end: 0,
            maxWidth: width,
            top: topOf(active),
            height: high,
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <Tip name={widthOf(shown.name) > lead ? shown.name : null} words={shown.words} />
        </View>
      )}
      {mark && scale.mark !== null && (
        <View
          role="listitem"
          accessible
          aria-label={onWeb ? undefined : `${mark.label} ${axis(mark.value)}`}
          style={[{ position: 'absolute', start: lead + 10, width: room, top: 0, height: before + all }, MARK]}
        >
          <Floating middle={scale.mark * room} room={room} style={{ alignItems: 'center' }}>
            <Label factor={TINY}>{mark.label}</Label>
            <Label factor={TINY}>{axis(mark.value)}</Label>
          </Floating>
          <View style={{ position: 'absolute', start: scale.mark * room - 1, top: before }}>
            <Dashes length={all} isRow={false} />
          </View>
        </View>
      )}
    </View>
  );
}

export function Bars<T extends BarsItem = BarsItem>(props: BarsProps<T>): ReactElement {
  const {
    data,
    label,
    look = 'columns',
    scale: size = 'm',
    format,
    short,
    labels,
    min,
    max,
    highlight,
    ...more
  } = props;
  const { grid, mark = null, empty = 'No data', locale, onSelect, style, 'aria-label': named, ...rest } = more;
  const theme = useTheme();
  const isRow = look === 'rows';
  const box = useRef<HostInstance>(null);
  const backward = useBackward(box);
  const [width, setWidth] = useState(0);
  const [sizes, setSizes] = useState<ReadonlyMap<string, number>>(() => new Map());
  const [hovered, setHovered] = useState(-1);
  const [focused, setFocused] = useState(-1);
  const [current, setCurrent] = useState(0);
  const last = data.length - 1;
  const at = Math.min(current, last);
  const roving = useRoving(() => String(at));
  const full = writerOf(format, locale);
  const axis = short ? writerOf(short, locale) : full;
  const scale = scaleOf(data, { min, max, grid, mark, highlight });
  const rows = data.map((item, i): Row => {
    const words = isNumber(item.value) ? full(item.value) : empty;
    return {
      name: item.label,
      words,
      short: isNumber(item.value) ? axis(item.value) : empty,
      span: scale.spans[i]!,
      isHot: i === scale.hot,
    };
  });
  const texts = [
    ...rows.flatMap(({ name, short: brief }) => [name, brief]),
    ...scale.ticks.map(({ value }) => axis(value)),
    ...(mark ? [mark.label, axis(mark.value)] : []),
  ];
  const isMeasured = width > 0 && texts.every((text) => !text || sizes.has(text));
  const active = hovered >= 0 ? hovered : focused;

  const onKeyDown = (event: KeyPress) => {
    if (event.key === 'Escape') {
      if (active >= 0) takeEscape();
      setHovered(-1);
      setFocused(-1);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const turn = isRtl(box.current) ? -1 : 1;
    const steps: Record<string, number> = isRow
      ? { ArrowUp: at - 1, ArrowDown: at + 1 }
      : { ArrowLeft: at - turn, ArrowRight: at + turn };
    const to = { ...steps, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    roving.aim();
    setCurrent(Math.min(last, Math.max(0, to)));
  };
  const stop = (index: number, place: ViewStyle, children: ReactNode) => {
    const spot = (
      <Pressable
        key={index}
        ref={roving.ref(String(index))}
        role={onSelect ? 'button' : ('listitem' as never)}
        aria-label={`${rows[index]!.name}: ${rows[index]!.words}`}
        layer={false}
        sink={0}
        ring={0}
        hitSlop={0}
        radius={4}
        {...webOnly({ tabIndex: index === at ? 0 : -1 })}
        onPress={() => onSelect?.(data[index]!, index)}
        onPressIn={(event) => {
          if (byTouch(event)) setHovered((now) => (now === index && !onSelect ? -1 : index));
        }}
        onHoverIn={() => setHovered(index)}
        onHoverOut={() => setHovered(-1)}
        onFocus={(event) => {
          setCurrent(index);
          if (isKeyboardFocus(event)) setFocused(index);
        }}
        onBlur={() => setFocused(-1)}
        style={[onSelect ? { flexGrow: 1 } : place, !onSelect && webOnly({ cursor: 'default' })]}
      >
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          style={[{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0 }, isRow && { justifyContent: 'center' }]}
        >
          {children}
        </View>
      </Pressable>
    );
    if (!onSelect) return spot;
    return (
      <View key={index} role="listitem" style={place}>
        {spot}
      </View>
    );
  };
  const plot: PlotProps = {
    rows,
    scale,
    axis,
    mark,
    mode: labels ?? (isRow ? 'all' : 'key'),
    empty,
    width,
    height: HEIGHTS[size],
    active: active <= last ? active : -1,
    backward,
    canPick: onSelect !== undefined,
    widthOf: (text) => sizes.get(text) ?? 0,
    stop,
  };
  return (
    <InRow value={false}>
      <View ref={box as never} {...rest} style={[{ alignSelf: 'stretch', minWidth: 0, gap: 10 }, style]}>
        {label != null && (
          <Words
            {...webOnly({ 'aria-hidden': true })}
            style={{ fontSize: theme.size * 0.9, lineHeight: theme.size * 0.9 * LINE }}
          >
            {label}
          </Words>
        )}
        <View
          role="list"
          aria-label={named ?? (textOf(label) || undefined)}
          {...webOnly({ onKeyDown, dir: backward ? 'rtl' : 'ltr' })}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={isMeasured ? null : { minHeight: isRow ? 0 : HEIGHTS[size] }}
        >
          {isMeasured && (isRow ? <Lines {...plot} /> : <Columns {...plot} />)}
        </View>
        <Ruler
          texts={texts.filter(Boolean)}
          sizes={sizes}
          onSize={(text, wide) => setSizes((now) => new Map(now).set(text, wide))}
        />
      </View>
    </InRow>
  );
}

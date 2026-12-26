import { Children, createContext, isValidElement, useContext, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import { controlRadius } from '../controls/button';
import { Glyph } from '../controls/glyph';
import { Pressable } from '../controls/pressable';
import type { PressableProps } from '../controls/pressable';
import { InRow } from '../layout/axis';
import { HAIRLINE } from '../layout/divider';
import { Paint, flat } from '../surface/paint';
import type { Radius } from '../surface/paint';
import { SCALES } from '../text/type';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { fade } from '../theme/color';
import { Scope, useTheme } from '../theme/theme';
import { webOnly } from '../web';

export interface ListProps extends ViewProps {
  look?: 'plain' | 'cards' | undefined;
  scale?: Scale | undefined;
  empty?: ReactNode;
  children?: ReactNode;
}

interface Place {
  first: boolean;
  last: boolean;
  inList: boolean;
  padded: boolean;
  look: 'plain' | 'cards' | undefined;
  scale: Scale;
}

const HEIGHTS: Readonly<Record<Scale, number>> = { s: 36, m: 44, l: 56 };
const ALONE: Place = { first: true, last: true, inList: false, padded: false, look: undefined, scale: 'm' };
const PlaceContext = createContext<Place>(ALONE);

const isPressed = (child: ReactNode) =>
  isValidElement<{ onPress?: unknown; onLongPress?: unknown }>(child) &&
  (child.type === ListTask || Boolean(child.props.onPress ?? child.props.onLongPress));

export function List({ look, scale = 'm', empty, style, children, ...rest }: ListProps): ReactElement | null {
  const { size } = useTheme();
  const rows = Children.toArray(children);
  if (!rows.length) return empty == null ? null : <Words muted>{empty}</Words>;
  const padded = look === 'cards' || rows.some(isPressed);
  return (
    <View role="list" {...rest} style={[{ gap: look === 'cards' ? 8 : 0, minWidth: 0 }, style]}>
      <Scope size={size * SCALES[scale]}>
        <InRow value={false}>
          {rows.map((row, i) => (
            <PlaceContext
              key={isValidElement(row) ? row.key : i}
              value={{ first: i === 0, last: i === rows.length - 1, inList: true, padded, look, scale }}
            >
              {row}
            </PlaceContext>
          ))}
        </InRow>
      </Scope>
    </View>
  );
}

export interface ListRowProps
  extends
    Omit<ViewProps, 'ref'>,
    Pick<PressableProps, 'ref' | 'onPress' | 'onLongPress' | 'disabled' | 'busy' | 'current'> {
  icon?: ReactNode;
  note?: ReactNode;
  end?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}

interface FrameProps extends ListRowProps {
  struck?: boolean;
}

function RowFrame({
  icon,
  note,
  end,
  actions,
  onPress,
  onLongPress,
  disabled,
  busy,
  current,
  struck = false,
  style,
  children,
  ref,
  ...rest
}: FrameProps): ReactElement {
  const { ink, size, skin, inner } = useTheme();
  const { first, last, inList, padded, look, scale } = useContext(PlaceContext);
  const active = Boolean(onPress ?? onLongPress);
  const small = controlRadius(skin, inner);
  const between = look ? small : 0;
  const outer = Math.max(between, inner);
  const radius: Radius = [first ? outer : between, last ? outer : between];
  const chosen = Boolean(current);
  const cards = look === 'cards';
  const line: StyleProp<ViewStyle> = [
    {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      minWidth: 0,
      minHeight: HEIGHTS[scale],
      paddingVertical: size * 0.45,
      paddingHorizontal: padded || active || chosen || look === 'cards' ? Math.max(12, small * 0.6) : 0,
    },
  ];
  const inside = (
    <>
      {chosen && (
        <View
          style={{
            position: 'absolute',
            top: '22%',
            bottom: '22%',
            start: 0,
            width: 0,
            borderStartWidth: 4,
            borderColor: ink,
            borderStyle: 'solid',
            borderRadius: 2,
          }}
        />
      )}
      <Words>{icon}</Words>
      <InRow value={false}>
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: size * 0.1 }}>
          <Words
            style={{ lineHeight: size * 1.3, textDecorationLine: struck ? 'line-through' : 'none' }}
            weight={chosen ? 700 : undefined}
          >
            {children}
          </Words>
          {note != null && (
            <Words muted={!chosen} style={{ fontSize: size * 0.86, lineHeight: size * 1.15 }}>
              {note}
            </Words>
          )}
        </View>
      </InRow>
      {end != null && (
        <View style={{ flexShrink: 1, maxWidth: '50%' }}>
          <InRow value={true}>
            <Words align="end" style={{ lineHeight: size * 1.3, fontVariant: ['tabular-nums'] }}>
              {end}
            </Words>
          </InRow>
        </View>
      )}
    </>
  );
  return (
    <View
      {...(inList ? { role: 'listitem' as const } : {})}
      {...(active ? {} : { ...rest, ...webOnly({ 'aria-current': current || undefined }) })}
      style={[
        { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
        inList && !first && !look && { borderTopWidth: 1, borderStyle: 'solid', borderColor: fade(ink, HAIRLINE) },
        style,
      ]}
    >
      {(cards || chosen) && (
        <Paint body={skin.tint} rim={cards ? flat(fade(ink, HAIRLINE)) : null} ring={1} radius={radius} />
      )}
      {active ? (
        <Pressable {...rest} {...{ ref, onPress, onLongPress, disabled, busy, current, radius }} style={line}>
          {inside}
        </Pressable>
      ) : (
        <View style={line}>{inside}</View>
      )}
      {actions != null && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginHorizontal: 4, flexShrink: 0 }}>
          <InRow value={true}>
            <Words>{actions}</Words>
          </InRow>
        </View>
      )}
    </View>
  );
}

export function ListRow(props: ListRowProps): ReactElement {
  return <RowFrame {...props} />;
}

export interface ListTaskProps extends Omit<
  ListRowProps,
  'onPress' | 'onLongPress' | 'current' | 'icon' | 'role' | 'aria-checked'
> {
  checked?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  onValueChange?: ((checked: boolean) => void) | undefined;
  indeterminate?: boolean | undefined;
}

function Box({ on, some }: { on: boolean; some: boolean }) {
  const { ink, skin, wall, size, forcedColors } = useTheme();
  const side = Math.max(20, size * 1.4);
  const filled = on || some;
  const radius = Math.min(side * 0.3, wall.r);
  return (
    <View style={{ width: side, height: side, flexShrink: 0, alignItems: 'center', justifyContent: 'center' }}>
      <Paint body={filled ? flat(ink) : null} rim={flat(ink)} ring={2} radius={radius} />
      {filled && (
        <Scope ink={forcedColors ? ink : skin.button.on}>
          <Glyph name={some ? 'less' : 'check'} size={side * 0.8} />
        </Scope>
      )}
    </View>
  );
}

export function ListTask({
  checked,
  defaultChecked = false,
  onValueChange,
  indeterminate = false,
  ...rest
}: ListTaskProps): ReactElement {
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  const toggle = () => {
    setOwn(!on);
    onValueChange?.(!on);
  };
  return (
    <RowFrame
      {...rest}
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : on}
      icon={<Box on={on} some={indeterminate} />}
      struck={on && !indeterminate}
      onPress={toggle}
    />
  );
}

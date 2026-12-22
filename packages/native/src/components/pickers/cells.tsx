import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable, TARGET } from '../controls/pressable';
import { controlRadius } from '../controls/button';
import { Paint, flat } from '../surface/paint';
import { Text } from '../text/text';
import { useTheme } from '../theme/theme';
import { onWeb, webOnly } from '../web';
import type { KeyPress, Roving } from './roving';

export interface CellProps {
  id: string;
  text: string;
  name: string;
  selected: boolean;
  now: boolean;
  nowName: string;
  disabled: boolean;
  stop: boolean;
  roving: Roving;
  option?: boolean | undefined;
  onPick: () => void;
}

const SHARE = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 } as const;

export function Cell(props: CellProps): ReactElement {
  const { id, text, name, selected, now, nowName, disabled, stop, roving, option = false, onPick } = props;
  const { ink, skin, inner, forcedColors } = useTheme();
  const radius = Math.min(20, controlRadius(skin, inner));
  const color = selected && !forcedColors ? skin.button.on : ink;
  return (
    <Pressable
      ref={roving.ref(id)}
      role={(onWeb ? (option ? 'option' : 'gridcell') : option ? 'radio' : 'button') as 'button'}
      aria-label={now && !onWeb ? `${name}, ${nowName}` : name}
      {...(option && !onWeb ? { 'aria-checked': selected } : { 'aria-selected': selected })}
      current={now && onWeb ? 'date' : undefined}
      disabled={disabled}
      {...webOnly({ tabIndex: stop ? 0 : -1 })}
      hitSlop={0}
      radius={radius}
      ink={color}
      sink={0}
      onPress={onPick}
      style={[{ height: TARGET, padding: 2 }, !option && SHARE]}
    >
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {forcedColors ? (
          <View style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: selected ? 3 : now ? 1 : 0 }]} />
        ) : selected ? (
          <Paint body={flat(ink)} radius={radius} />
        ) : now ? (
          <Paint rim={flat(ink)} ring={1.5} radius={radius} />
        ) : null}
        <Text
          scale="s"
          numberOfLines={1}
          align="center"
          weight={selected ? 700 : undefined}
          style={{ color: forcedColors ? undefined : color, fontVariant: ['tabular-nums'] }}
        >
          {text}
        </Text>
        {now && (
          <View
            style={{
              position: 'absolute',
              bottom: 5,
              width: 12,
              height: 2,
              borderRadius: 1,
              backgroundColor: forcedColors ? 'CanvasText' : color,
            }}
          />
        )}
      </View>
    </Pressable>
  );
}

export const Gap = (): ReactElement => (
  <View {...webOnly({ role: 'gridcell' })} style={[{ height: TARGET, padding: 2 }, SHARE]} />
);

export const Line = ({ children }: { children?: ReactNode }): ReactElement => (
  <View {...webOnly({ role: 'row' })} style={{ flexDirection: 'row' }}>
    {children}
  </View>
);

export interface GridProps {
  label: string;
  onKey: (event: KeyPress) => void;
  children?: ReactNode;
}

export const Grid = ({ label, onKey, children }: GridProps): ReactElement => (
  <View {...webOnly({ role: 'grid', 'aria-label': label, onKeyDown: onKey })}>{children}</View>
);

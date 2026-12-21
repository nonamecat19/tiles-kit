import type { ReactElement, Ref } from 'react';
import { View } from 'react-native';
import type { HostInstance, ViewProps, ViewStyle } from 'react-native';
import { InRow } from './axis';
import type { Scale } from '../text/type';

export type Space = Scale | number;
export type StackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type StackJustify = 'start' | 'center' | 'end' | 'between';

export interface StackProps extends Omit<ViewProps, 'ref'> {
  ref?: Ref<HostInstance> | undefined;
  gap?: Space | undefined;
  pad?: Space | undefined;
  align?: StackAlign | undefined;
  justify?: StackJustify | undefined;
  wrap?: boolean | undefined;
  grow?: boolean | undefined;
}

const SPACES: Readonly<Record<Scale, number>> = { s: 8, m: 12, l: 20 };
const SIDES = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
  baseline: 'baseline',
  between: 'space-between',
} as const satisfies Record<string, NonNullable<ViewStyle['alignItems'] | ViewStyle['justifyContent']>>;

export const spaceOf = (space: Space): number => (typeof space === 'number' ? space : SPACES[space]);

function line(direction: 'row' | 'column', props: StackProps): ReactElement {
  const { gap = 'm', pad = 0, align = direction === 'row' ? 'center' : 'stretch', justify = 'start' } = props;
  const { gap: _gap, pad: _pad, align: _align, justify: _justify, wrap, grow, style, children, ...rest } = props;
  return (
    <View
      {...rest}
      style={[
        {
          flexDirection: direction,
          gap: spaceOf(gap),
          padding: spaceOf(pad),
          alignItems: SIDES[align],
          justifyContent: SIDES[justify],
        },
        wrap && { flexWrap: 'wrap' },
        grow && { flexGrow: 1, flexShrink: 1, minWidth: 0 },
        style,
      ]}
    >
      <InRow value={direction === 'row'}>{children}</InRow>
    </View>
  );
}

export const Stack = (props: StackProps): ReactElement => line('column', props);
export const Row = (props: StackProps): ReactElement => line('row', props);

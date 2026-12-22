import { Children, isValidElement, useContext } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';
import type { HostInstance, LayoutChangeEvent, ViewProps } from 'react-native';
import { InRow } from './axis';
import { columnsOf, shareOf } from './columns';
import { spaceOf } from './stack';
import type { Space } from './stack';
import { useWidth } from './width';

export interface GridProps extends ViewProps {
  columns?: number | undefined;
  min?: number | undefined;
  gap?: Space | undefined;
  children?: ReactNode;
}

export function Grid({ columns, min, gap = 'm', style, onLayout, children, ...rest }: GridProps): ReactElement {
  const inRow = useContext(InRow);
  const { fontScale } = useWindowDimensions();
  const { width, props } = useWidth<HostInstance>();
  const between = spaceOf(gap);
  const least = min === undefined ? undefined : min * Math.max(1, fontScale);
  const count = columnsOf({ columns, min: least, gap: between, width });
  return (
    <View
      {...rest}
      ref={props.ref}
      onLayout={(event: LayoutChangeEvent) => {
        props.onLayout(event);
        onLayout?.(event);
      }}
      style={[
        { flexDirection: 'row', flexWrap: 'wrap', rowGap: between, minWidth: 0 },
        inRow ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 } : { alignSelf: 'stretch' },
        style,
      ]}
    >
      <InRow value={false}>
        {Children.toArray(children).map((item, i) => {
          const column = i % count;
          return (
            <View
              key={isValidElement(item) ? item.key : i}
              style={{ flexDirection: 'row', width: shareOf(count), minWidth: 0 }}
            >
              <View style={{ width: (between * column) / count, flexShrink: 0 }} />
              <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }}>{item}</View>
              <View style={{ width: (between * (count - 1 - column)) / count, flexShrink: 0 }} />
            </View>
          );
        })}
      </InRow>
    </View>
  );
}

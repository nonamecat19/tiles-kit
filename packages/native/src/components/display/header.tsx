import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';
import { InRow } from '../layout/axis';
import { Heading } from '../text/text';
import type { HeadingLevel } from '../text/text';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { useTheme } from '../theme/theme';

export interface HeaderProps extends Omit<ViewProps, 'children'> {
  title: ReactNode;
  note?: ReactNode;
  start?: ReactNode;
  actions?: ReactNode;
  level?: HeadingLevel | undefined;
  scale?: Scale | undefined;
}

const TITLES: Readonly<Record<Scale, number>> = { s: 1.12, m: 1.45, l: 2 };

export function Header({
  title,
  note,
  start,
  actions,
  level = 2,
  scale = level === 1 ? 'l' : level === 2 ? 'm' : 's',
  style,
  ...rest
}: HeaderProps): ReactElement {
  const { size } = useTheme();
  const big = size * TITLES[scale];
  return (
    <View
      {...rest}
      style={[
        { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: size, rowGap: size * 0.7 },
        { minWidth: 0 },
        style,
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          flexGrow: 1,
          flexShrink: 1,
          flexBasis: size * 10,
          minWidth: 0,
          maxWidth: '100%',
        }}
      >
        <Words>{start}</Words>
        <InRow value={false}>
          <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, gap: size * 0.25 }}>
            {title != null && (
              <Heading level={level} style={{ fontSize: big, lineHeight: big * 1.2 }}>
                {title}
              </Heading>
            )}
            {note != null && (
              <Words muted style={{ fontSize: size * 0.92, lineHeight: size * 1.25 }}>
                {note}
              </Words>
            )}
          </View>
        </InRow>
      </View>
      {actions != null && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, maxWidth: '100%' }}>
          <InRow value={true}>
            <Words>{actions}</Words>
          </InRow>
        </View>
      )}
    </View>
  );
}

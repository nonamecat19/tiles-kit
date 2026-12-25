import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';
import { InRow } from '../layout/axis';
import { Paint } from '../surface/paint';
import { Words } from '../text/words';
import { fade } from '../theme/color';
import { useTheme } from '../theme/theme';

export interface KbdProps extends Omit<ViewProps, 'children'> {
  children: ReactNode;
}

export function Kbd({ children, style, ...rest }: KbdProps): ReactElement {
  const { ink, skin, size } = useTheme();
  const font = size * 0.82;
  const radius = Math.min(6, skin.button.r ?? 6);
  return (
    <View
      {...rest}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: 'center',
          flexShrink: 0,
          minWidth: font * 1.8,
          paddingVertical: font * 0.15,
          paddingHorizontal: font * 0.45,
          borderWidth: 1,
          borderBottomWidth: 3,
          borderStyle: 'solid',
          borderColor: fade(ink, 0.45),
          borderRadius: radius,
        },
        style,
      ]}
    >
      <Paint body={skin.tint} radius={Math.max(0, radius - 1)} />
      <InRow value>
        <Words align="center" style={{ fontSize: font, lineHeight: font * 1.3 }}>
          {children}
        </Words>
      </InRow>
    </View>
  );
}

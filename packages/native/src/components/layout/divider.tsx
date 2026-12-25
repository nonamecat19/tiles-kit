import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';
import { Words } from '../text/words';
import { fade } from '../theme/color';
import { useTheme } from '../theme/theme';
import { webOnly } from '../web';
import { InRow } from './axis';

export const HAIRLINE = 0.28;
const middle = { alignSelf: 'center' } as const;

export type DividerProps = Omit<ViewProps, 'children'> &
  ({ vertical?: boolean | undefined; label?: undefined } | { vertical?: undefined; label: ReactNode });

export function Divider({ vertical = false, label, style, ...rest }: DividerProps): ReactElement {
  const { ink, size } = useTheme();
  const line = { borderColor: fade(ink, HAIRLINE), borderStyle: 'solid', alignSelf: 'stretch', flexShrink: 0 } as const;
  if (label != null) {
    const small = size * 0.86;
    const side = (
      <View aria-hidden style={[line, { flexGrow: 1, flexBasis: 16, borderTopWidth: 1, height: 0 }, middle]} />
    );
    return (
      <View
        {...rest}
        style={[
          { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: small * 0.8, minWidth: 0 },
          style,
        ]}
      >
        {side}
        <InRow value>
          <Words align="center" style={{ fontSize: small, lineHeight: small * 1.35 }}>
            {label}
          </Words>
        </InRow>
        {side}
      </View>
    );
  }
  return (
    <View
      role="separator"
      {...webOnly({ 'aria-orientation': vertical ? 'vertical' : undefined })}
      {...rest}
      style={[line, vertical ? { borderStartWidth: 1, width: 0 } : { borderTopWidth: 1, height: 0 }, style]}
    />
  );
}

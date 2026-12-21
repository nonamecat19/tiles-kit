import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';
import { fade } from '../theme/color';
import { useTheme } from '../theme/theme';
import { webOnly } from '../web';

export const HAIRLINE = 0.28;

export interface DividerProps extends ViewProps {
  vertical?: boolean | undefined;
}

export function Divider({ vertical = false, style, ...rest }: DividerProps): ReactElement {
  const { ink } = useTheme();
  const line = { borderColor: fade(ink, HAIRLINE), borderStyle: 'solid', alignSelf: 'stretch', flexShrink: 0 } as const;
  return (
    <View
      role="separator"
      {...webOnly({ 'aria-orientation': vertical ? 'vertical' : undefined })}
      {...rest}
      style={[line, vertical ? { borderStartWidth: 1, width: 0 } : { borderTopWidth: 1, height: 0 }, style]}
    />
  );
}

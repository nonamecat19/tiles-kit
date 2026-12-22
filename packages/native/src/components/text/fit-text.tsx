import { useContext } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import type { HostInstance, TextInstance, TextStyle } from 'react-native';
import { InRow } from '../layout/axis';
import { useWidth } from '../layout/width';
import { useTheme } from '../theme/theme';
import { webOnly } from '../web';
import { fitOf } from './fit';
import { Text } from './text';
import type { TextProps } from './text';
import { SCALES } from './type';

type Owned = 'children' | 'ref' | 'numberOfLines' | 'adjustsFontSizeToFit' | 'minimumFontScale' | 'onLayout';

export interface FitTextProps extends Omit<TextProps, Owned> {
  children: string | number | readonly (string | number)[];
  minScale?: number | undefined;
  wrap?: boolean | undefined;
}

const LONGEST = 20000;
const EVEN = webOnly({ textRendering: 'geometricPrecision' });

export function FitText(props: FitTextProps): ReactElement {
  const {
    children,
    minScale = 0.5,
    wrap = false,
    style,
    allowFontScaling = true,
    maxFontSizeMultiplier,
    ...rest
  } = props;
  const { scale, num, weight } = rest;
  const { size: around, type } = useTheme();
  const { fontScale } = useWindowDimensions();
  const inRow = useContext(InRow);
  const box = useWidth<HostInstance>();
  const line = useWidth<TextInstance>();
  const own: TextStyle = StyleSheet.flatten(style) ?? {};
  const base = own.fontSize ?? around * SCALES[scale ?? 'm'];
  const height = own.lineHeight ?? base * 1.35;
  const space = own.letterSpacing ?? (num ? type.num.space * base : 0);
  const grown = allowFontScaling ? Math.min(fontScale, maxFontSizeMultiplier || Infinity) : 1;
  const full = base * grown;
  const { size, fits } = fitOf({ full, minScale, natural: line.width, room: box.width });
  const at = (font: number) => [
    style,
    EVEN,
    { fontSize: font, lineHeight: (height * font) / base, letterSpacing: (space * font) / base },
  ];
  const text = Array.isArray(children) ? children.join('') : String(children);
  return (
    <View {...box.props} style={inRow ? { flexShrink: 1, minWidth: 0 } : { minWidth: 0, maxWidth: '100%' }}>
      <InRow value={false}>
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          style={[
            { position: 'absolute', width: 0, height: 0, overflow: 'hidden', opacity: 0, pointerEvents: 'none' },
            webOnly({ visibility: 'hidden' }),
          ]}
        >
          <View style={{ width: LONGEST, alignItems: 'flex-start' }}>
            <Text {...{ num, weight }} {...line.props} allowFontScaling={false} numberOfLines={1} style={at(full)}>
              {text}
            </Text>
          </View>
        </View>
        <View style={{ width: Math.ceil(line.width ?? 0), maxWidth: '100%', height: 0 }} />
        <Text {...rest} allowFontScaling={false} numberOfLines={wrap && !fits ? undefined : 1} style={at(size)}>
          {text}
        </Text>
      </InRow>
    </View>
  );
}

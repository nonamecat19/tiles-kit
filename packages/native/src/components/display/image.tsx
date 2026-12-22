import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Image as Base, StyleSheet, View } from 'react-native';
import type { ImageSourcePropType, ImageStyle, ViewProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { HAIRLINE } from '../layout/divider';
import { Paint, cornerStyle, flat } from '../surface/paint';
import type { Radius } from '../surface/paint';
import { Icon } from '../text/icon';
import { Words } from '../text/words';
import { fade } from '../theme/color';
import { useTheme } from '../theme/theme';
import { Skeleton } from './loading';

export interface ImageParts {
  source: ImageSourcePropType;
  fit: 'cover' | 'contain';
  style: ImageStyle;
  onLoad: () => void;
  onError: () => void;
}

export interface ImageProps extends Omit<ViewProps, 'children' | 'role'> {
  src: string | ImageSourcePropType | null | undefined;
  alt: string;
  ratio?: number | undefined;
  fit?: 'cover' | 'contain' | undefined;
  radius?: Radius | undefined;
  fallback?: ReactNode;
  failedLabel?: string | undefined;
  render?: ((parts: ImageParts) => ReactElement) | undefined;
}

type Phase = 'loading' | 'shown' | 'failed';

const PICTURE =
  'M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1M4.5 16.5 9 12l4 4 2.5-2.5 4 4M15 9v.01';
const HIDDEN = { 'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' as const };

const picture = ({ source, fit, ...rest }: ImageParts) => (
  <Base {...rest} source={source} resizeMode={fit} alt="" aria-hidden />
);

export function Image({
  src,
  alt,
  ratio = 1,
  fit = 'cover',
  radius: own,
  fallback,
  failedLabel = 'Image did not load',
  render = picture,
  style,
  ...rest
}: ImageProps): ReactElement {
  const { skin, ink, wall, inner, nested } = useTheme();
  const source = typeof src === 'string' ? (src === '' ? null : { uri: src }) : (src ?? null);
  const key = JSON.stringify(source);
  const [state, setState] = useState<{ key: string; phase: Phase }>({ key, phase: 'loading' });
  const phase = source === null ? 'empty' : state.key === key ? state.phase : 'loading';
  const settle = (next: Phase) => () => setState({ key, phase: next });
  const radius = own ?? (nested ? inner : wall.r);
  const corners = cornerStyle(radius, wall.corner);
  const name = phase === 'failed' ? `${alt}: ${failedLabel}` : alt;
  const spoken =
    alt === ''
      ? HIDDEN
      : { role: 'img' as const, 'aria-label': name, accessible: true, 'aria-busy': phase === 'loading' || undefined };
  return (
    <View {...rest} {...spoken} style={[{ width: '100%', maxWidth: '100%', aspectRatio: ratio }, style]}>
      {source !== null && phase !== 'failed' && (
        <View key={key} {...HIDDEN} style={[StyleSheet.absoluteFill, corners, { overflow: 'hidden' }]}>
          {render({
            source,
            fit,
            style: { width: '100%', height: '100%', opacity: phase === 'shown' ? 1 : 0 },
            onLoad: settle('shown'),
            onError: settle('failed'),
          })}
        </View>
      )}
      {phase === 'loading' && <Skeleton shape="block" style={[StyleSheet.absoluteFill, { height: '100%' }, corners]} />}
      {(phase === 'empty' || phase === 'failed') && (
        <>
          <Paint body={skin.tint} rim={flat(fade(ink, HAIRLINE))} ring={1} radius={radius} />
          <View
            {...HIDDEN}
            style={[
              StyleSheet.absoluteFill,
              corners,
              { alignItems: 'center', justifyContent: 'center', padding: 8, gap: 6, overflow: 'hidden' },
            ]}
          >
            {fallback === undefined ? (
              <Icon size={24}>
                <Svg viewBox="0 0 24 24">
                  <Path d={phase === 'failed' ? `${PICTURE}M3 3l18 18` : PICTURE} />
                </Svg>
              </Icon>
            ) : (
              <Words align="center">{fallback}</Words>
            )}
          </View>
        </>
      )}
    </View>
  );
}

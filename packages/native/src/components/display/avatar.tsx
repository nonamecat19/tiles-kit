import { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import type { ImageSourcePropType, ImageStyle, ViewProps } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import type { CornerStyle } from '../../settings';
import { controlRadius } from '../controls/button';
import { HAIRLINE } from '../layout/divider';
import { Paint, cornerStyle, flat } from '../surface/paint';
import { Text } from '../text/text';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { fade } from '../theme/color';
import { Scope, useTheme } from '../theme/theme';

export interface AvatarProps extends Omit<ViewProps, 'children'> {
  name?: string | undefined;
  src?: string | ImageSourcePropType | null | undefined;
  initials?: string | undefined;
  icon?: ReactNode;
  square?: boolean | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
}

const SIZES: Readonly<Record<Scale, number>> = { s: 28, m: 40, l: 64 };

export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/);
  const ends = words.length > 1 ? [words[0]!, words.at(-1)!] : words;
  return ends
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
}

function Photo({ source, radius, corner }: { source: ImageSourcePropType; radius: number; corner: CornerStyle }) {
  const [broken, setBroken] = useState(false);
  if (broken) return null;
  return (
    <Image
      source={source}
      alt=""
      aria-hidden
      resizeMode="cover"
      onError={() => setBroken(true)}
      style={[
        { position: 'absolute', top: 0, start: 0, width: '100%', height: '100%' },
        cornerStyle(radius, corner) as ImageStyle,
      ]}
    />
  );
}

export function Avatar({
  name,
  src,
  initials = initialsOf(name ?? ''),
  icon,
  square = false,
  tone,
  scale = 'm',
  style,
  ...rest
}: AvatarProps): ReactElement {
  const { ink: around, inner, wall } = useTheme();
  const corner = square ? wall.corner : 'round';
  const { skin } = useTheme(tone);
  const { fontScale } = useWindowDimensions();
  const box = SIZES[scale] * Math.max(1, fontScale);
  const letters = SIZES[scale] * 0.38;
  const ink = tone ? skin.ink : around;
  const radius = square ? Math.min(controlRadius(skin, inner), box * 0.3) : box / 2;
  const naming = name
    ? { role: 'img' as const, 'aria-label': name, accessible: true }
    : { 'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' as const };
  const source = typeof src === 'string' ? { uri: src } : src;
  return (
    <View
      {...naming}
      {...rest}
      style={[{ width: box, height: box, flexShrink: 0, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <Paint
        body={tone ? skin.small : skin.tint}
        rim={flat(fade(ink, HAIRLINE))}
        ring={1}
        {...{ radius, corner, ink }}
      />
      <Scope tone={tone} ink={ink} size={icon ? SIZES[scale] * 0.4 : letters}>
        {icon == null ? (
          <Text aria-hidden style={{ lineHeight: letters * 1.2 }} numberOfLines={1}>
            {initials}
          </Text>
        ) : (
          <Words>{icon}</Words>
        )}
      </Scope>
      {source && <Photo key={typeof src === 'string' ? src : JSON.stringify(src)} {...{ source, radius, corner }} />}
    </View>
  );
}

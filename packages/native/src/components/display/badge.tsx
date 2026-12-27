import { useContext } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { controlRadius } from '../controls/button';
import { InRow } from '../layout/axis';
import { HAIRLINE } from '../layout/divider';
import { Paint, flat } from '../surface/paint';
import type { PaintProps } from '../surface/paint';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { fade } from '../theme/color';
import { Scope, useTheme } from '../theme/theme';
import { Mark, statusOf } from './signs';
import type { Kind } from './signs';

export interface BadgeProps extends ViewProps {
  kind?: Kind | undefined;
  dot?: boolean | undefined;
  look?: 'hot' | 'soft' | 'line' | 'plain' | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  children?: ReactNode;
}

const HEIGHTS: Readonly<Record<Scale, number>> = { s: 20, m: 24, l: 30 };
const FONTS: Readonly<Record<Scale, number>> = { s: 0.72, m: 0.8, l: 0.94 };

export function Badge({
  kind,
  dot = kind !== undefined,
  look,
  tone: wanted,
  scale = 'm',
  style,
  children,
  ...rest
}: BadgeProps): ReactElement {
  const inRow = useContext(InRow);
  const status = statusOf(kind);
  const tone = status ? undefined : wanted;
  const { ink: around, size, inner, wall } = useTheme();
  const { skin } = useTheme(tone);
  const height = HEIGHTS[scale];
  const font = size * FONTS[scale];
  const edge = (ink: string): PaintProps => ({ rim: flat(fade(ink, HAIRLINE)), ring: 1 });
  const looks: Record<'hot' | 'soft' | 'line' | 'plain' | 'none', [ink: string, paint: PaintProps]> = {
    hot: [skin.button.onHot, { body: flat(skin.hot) }],
    soft: [around, { body: skin.tint, ...edge(around) }],
    line: [around, { rim: flat(around), ring: Math.min(2, Math.max(1.5, wall.ring)) }],
    plain: [around, {}],
    none: tone ? [skin.ink, { body: skin.small, ...edge(skin.ink) }] : [skin.button.on, { body: flat(around) }],
  };
  const solid = status !== null && (!look || look === 'hot');
  const [ink, paint]: [ink: string, paint: PaintProps] = solid
    ? [skin.status[status].on, { body: flat(skin.status[status].fill), rim: flat(around), ring: 1 }]
    : looks[look ?? 'none'];
  return (
    <View
      {...rest}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: font * 0.4,
          minWidth: height,
          minHeight: height,
          maxWidth: '100%',
          paddingVertical: font * 0.15,
          paddingHorizontal: look === 'plain' ? 0 : font * 0.6,
        },
        inRow ? { flexShrink: 1 } : { alignSelf: 'flex-start' },
        style,
      ]}
    >
      <Paint {...paint} radius={Math.min(controlRadius(skin, inner), height / 2)} ink={ink} />
      <Scope tone={tone} ink={ink} size={font}>
        {dot && <Mark kind={kind} status={solid ? null : status} size={font * 1.15} />}
        <InRow value={true}>
          <Words align="center" style={{ lineHeight: font * 1.25, fontVariant: ['tabular-nums'] }}>
            {children}
          </Words>
        </InRow>
      </Scope>
    </View>
  );
}

export interface DotProps extends Omit<ViewProps, 'children'> {
  label: string;
  kind?: Kind | undefined;
  scale?: Scale | undefined;
}

const DOTS: Readonly<Record<Scale, number>> = { s: 10, m: 14, l: 20 };

export function Dot({ label, kind, scale = 'm', ...rest }: DotProps): ReactElement {
  return (
    <View {...rest}>
      <Mark kind={kind} size={DOTS[scale]} label={label} />
    </View>
  );
}

import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';
import type { Tone } from '@tiles-kit/themes';
import { controlRadius } from '../controls/button';
import { InRow } from '../layout/axis';
import { HAIRLINE } from '../layout/divider';
import { Edge } from '../surface/edge';
import { flat } from '../surface/paint';
import { Heading } from '../text/text';
import type { HeadingLevel } from '../text/text';
import { Words } from '../text/words';
import { fade, mix } from '../theme/color';
import { Scope, innerRadius, useTheme } from '../theme/theme';
import { Mark, WORDS, statusOf } from './signs';
import type { Kind } from './signs';

export interface NoticeProps extends ViewProps {
  kind?: Kind | undefined;
  word?: string | undefined;
  title?: ReactNode;
  actions?: ReactNode;
  tone?: Tone | undefined;
}

const PAD = 14;

export function Notice({
  kind = 'info',
  word = WORDS[kind],
  title,
  actions,
  tone,
  style,
  children,
  ...rest
}: NoticeProps): ReactElement {
  const { ink: around, inner, size, wall } = useTheme();
  const { skin } = useTheme(tone);
  const ink = tone ? skin.ink : around;
  const radius = controlRadius(skin, inner);
  const urgent = kind === 'error';
  const status = statusOf(kind);
  const line = urgent ? Math.max(2, wall.ring) : 1;
  const edge = status
    ? {
        rim: flat(skin.status[status].fill),
        ring: line + 3,
        line: { color: ink, ring: line, forced: urgent ? 3 : 1 },
      }
    : { rim: flat(fade(ink, HAIRLINE)), ring: 1 };
  return (
    <View
      role={urgent ? 'alert' : 'status'}
      accessibilityLiveRegion={urgent ? 'assertive' : 'polite'}
      {...rest}
      style={[{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: PAD, minWidth: 0 }, style]}
    >
      <Edge body={tone ? skin.body : skin.tint} {...edge} {...{ radius, ink }} />
      <Scope tone={tone} ink={ink} inner={innerRadius(radius, PAD)}>
        <Mark kind={kind} size={size * 1.35} label={word} />
        <InRow value={false}>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: size * 0.2 }}>
            {title != null && <Words weight={700}>{title}</Words>}
            {children != null && (
              <Words style={title != null && { color: mix(skin.muted, ink, 0.7) }}>{children}</Words>
            )}
            {actions != null && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                <InRow value={true}>
                  <Words>{actions}</Words>
                </InRow>
              </View>
            )}
          </View>
        </InRow>
      </Scope>
    </View>
  );
}

export interface EmptyProps extends ViewProps {
  title?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  level?: HeadingLevel | undefined;
}

export function Empty({ title, icon, actions, level, style, children, ...rest }: EmptyProps): ReactElement {
  const { size } = useTheme();
  const big = size * 1.12;
  return (
    <View
      {...rest}
      style={[
        { alignItems: 'center', justifyContent: 'center', gap: size * 0.5, minWidth: 0 },
        { paddingVertical: 24, paddingHorizontal: 12 },
        style,
      ]}
    >
      <InRow value={false}>
        {icon != null && (
          <Scope size={size * 1.7}>
            <Words>{icon}</Words>
          </Scope>
        )}
        {title != null &&
          (level ? (
            <Heading level={level} align="center" style={{ fontSize: big, lineHeight: big * 1.3, maxWidth: '100%' }}>
              {title}
            </Heading>
          ) : (
            <Words weight={700} align="center" scale="l" style={{ maxWidth: '100%' }}>
              {title}
            </Words>
          ))}
        {children != null && (
          <View style={{ width: '100%', maxWidth: size * 32 }}>
            <Words muted align="center">
              {children}
            </Words>
          </View>
        )}
        {actions != null && (
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: size * 0.5 }}
          >
            <InRow value={true}>
              <Words>{actions}</Words>
            </InRow>
          </View>
        )}
      </InRow>
    </View>
  );
}

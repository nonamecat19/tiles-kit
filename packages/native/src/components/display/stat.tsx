import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';
import { InRow } from '../layout/axis';
import { Paint } from '../surface/paint';
import type { Scale } from '../text/type';
import { Words } from '../text/words';
import { Scope, useTheme } from '../theme/theme';
import { Mark, statusOf } from './signs';
import type { Kind } from './signs';

export interface StatProps extends Omit<ViewProps, 'children'> {
  caption: ReactNode;
  value: ReactNode;
  delta?: ReactNode;
  trend?: 'up' | 'down' | undefined;
  trendLabel?: string | undefined;
  kind?: Kind | undefined;
  icon?: ReactNode;
  scale?: Scale | undefined;
}

const VALUES: Readonly<Record<Scale, number>> = { s: 1.4, m: 2, l: 3 };

export function Stat({
  caption,
  value,
  delta,
  trend,
  trendLabel = trend === 'down' ? 'Down' : 'Up',
  kind,
  icon,
  scale = 'm',
  style,
  ...rest
}: StatProps): ReactElement {
  const { size, type, skin } = useTheme();
  const big = size * VALUES[scale] * type.num.scale;
  const small = size * 0.86;
  return (
    <View {...rest} style={[{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, minWidth: 0 }, style]}>
      <InRow value={false}>
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, gap: size * 0.2 }}>
          <Words muted style={{ fontSize: small, lineHeight: small * 1.3 }}>
            {caption}
          </Words>
          <Words num style={{ fontSize: big, lineHeight: big * 1.15, letterSpacing: type.num.space * big }}>
            {value}
          </Words>
          {delta != null && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: small * 0.4 }}>
              {trend && (
                <Mark kind={trend} status={kind ? statusOf(kind) : undefined} size={small * 1.3} label={trendLabel} />
              )}
              <InRow value={true}>
                <View style={{ flexShrink: 1, minWidth: 0 }}>
                  {skin.plate && <Paint body={skin.plate} radius={2} />}
                  <Words style={{ fontSize: small, lineHeight: small * 1.3, fontVariant: ['tabular-nums'] }}>
                    {delta}
                  </Words>
                </View>
              </InRow>
            </View>
          )}
        </View>
      </InRow>
      {icon != null && (
        <Scope size={size * 1.2}>
          <Words>{icon}</Words>
        </Scope>
      )}
    </View>
  );
}

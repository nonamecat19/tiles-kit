import type { ComponentProps, ReactElement, ReactNode } from 'react';
import type { NotificationKind, Scale } from '@tiles-kit/components';

export interface StatProps extends Omit<ComponentProps<'div'>, 'children'> {
  caption: ReactNode;
  value: ReactNode;
  delta?: ReactNode;
  trend?: 'up' | 'down' | undefined;
  kind?: NotificationKind | undefined;
  trendLabel?: string | undefined;
  icon?: ReactNode;
  scale?: Scale | undefined;
}

export function Stat({
  caption,
  value,
  delta,
  trend,
  kind,
  trendLabel = trend === 'down' ? 'Down' : 'Up',
  icon,
  scale,
  ...rest
}: StatProps): ReactElement {
  return (
    <div {...rest} data-tk="stat" data-scale={scale}>
      <span data-part="caption">{caption}</span>
      <span data-part="value">{value}</span>
      {delta != null && (
        <span data-part="delta" data-trend={trend} data-kind={kind}>
          {trend && <span data-part="word">{`${trendLabel} `}</span>}
          <span>{delta}</span>
        </span>
      )}
      {icon != null && <span data-part="icon">{icon}</span>}
    </div>
  );
}

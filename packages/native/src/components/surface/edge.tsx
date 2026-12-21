import type { ReactElement } from 'react';
import { useTheme } from '../theme/theme';
import { Paint, flat } from './paint';
import type { PaintProps } from './paint';

export interface Line {
  color: string;
  ring: number;
  forced?: number | undefined;
}

export interface EdgeProps extends PaintProps {
  line?: Line | null | undefined;
}

export function Edge({ line, ...paint }: EdgeProps): ReactElement {
  const { forcedColors } = useTheme();
  if (!line) return <Paint {...paint} />;
  const rim = flat(line.color);
  if (forcedColors) return <Paint {...paint} rim={rim} ring={line.forced ?? 1} />;
  return (
    <>
      <Paint {...paint} />
      <Paint rim={rim} ring={line.ring} radius={paint.radius} ink={paint.ink} />
    </>
  );
}

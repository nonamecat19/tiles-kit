import { useId } from 'react';
import type { ReactElement } from 'react';
import Svg, { Defs, G, Mask, Path } from 'react-native-svg';
import type { StatusKind } from '@tiles-kit/themes';
import { Icon } from '../text/icon';
import { useTheme } from '../theme/theme';

export type Kind = 'info' | 'done' | 'warning' | 'error';

export const WORDS: Readonly<Record<Kind, string>> = {
  info: 'Information',
  done: 'Done',
  warning: 'Warning',
  error: 'Error',
};

type Extra = 'fault' | 'up' | 'down';
const DISC = 'M12 .5a11.5 11.5 0 1 0 0 23a11.5 11.5 0 1 0 0-23Z';
const SIGNS: Readonly<Record<Kind | Extra, readonly [shape: string, sign: string]>> = {
  info: [DISC, 'M12 11.5v6M12 6.5v.01'],
  done: [DISC, 'M7 12.5l3.5 3.5L17 8.5'],
  warning: ['M12 2 23 22H1Z', 'M12 9.5v5M12 18.7v.01'],
  error: ['M7.3.5h9.4l6.8 6.8v9.4l-6.8 6.8H7.3L.5 16.7V7.3Z', 'M8 8l8 8M16 8l-8 8'],
  fault: [DISC, 'M12 6.2v6.6M12 17.4v.01'],
  up: [DISC, 'M12 6.5 17 15H7Z'],
  down: [DISC, 'M12 17.5 17 9H7Z'],
};

const LINE = 1.25;
const CORES: Readonly<Record<StatusKind | Extra, readonly [x: number, y: number, r: number]>> = {
  done: [12, 12, 11.5],
  warning: [12, 15.5, 7.5],
  error: [12, 12, 11.5],
  fault: [12, 12, 11.5],
  up: [12, 12, 11.5],
  down: [12, 12, 11.5],
};

const MEANT: Readonly<Record<Kind | Extra, StatusKind | null>> = {
  info: null,
  done: 'done',
  warning: 'warning',
  error: 'error',
  fault: 'error',
  up: 'done',
  down: 'error',
};

export const statusOf = (kind: Kind | undefined): StatusKind | null => (kind && kind !== 'info' ? kind : null);

export const shrink = ([x, y, r]: readonly [x: number, y: number, r: number], by: number): string => {
  const scale = Math.max(0, (r - by) / r);
  return `matrix(${scale} 0 0 ${scale} ${x * (1 - scale)} ${y * (1 - scale)})`;
};

export interface MarkProps {
  kind?: Kind | Extra | undefined;
  status?: StatusKind | null | undefined;
  size: number;
  label?: string | undefined;
}

export function Mark({ kind, status = MEANT[kind ?? 'info'], size, label }: MarkProps): ReactElement {
  const { skin, forcedColors } = useTheme();
  const id = `tk${useId().replace(/\W/g, '')}`;
  const [shape, sign] = kind ? SIGNS[kind] : [DISC, ''];
  const rounded = (color: string) =>
    kind === 'warning' ? { stroke: color, strokeWidth: 2, strokeLinejoin: 'round' as const } : {};
  const arrow = kind === 'up' || kind === 'down';
  const lines = { d: sign, strokeWidth: arrow ? 1 : 2.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const drawn = (color: string) => ({ ...lines, stroke: color, fill: arrow ? color : 'none' });
  if (status && kind && kind !== 'info' && !forcedColors) {
    const { fill, on } = skin.status[status];
    return (
      <Icon size={size} label={label}>
        {({ color }) => (
          <Svg width={size} height={size} viewBox="0 0 24 24">
            <Path d={shape} fill={color} {...rounded(color)} />
            <G transform={shrink(CORES[kind], (LINE * 24) / size)}>
              <Path d={shape} fill={fill} {...rounded(fill)} />
            </G>
            <Path {...drawn(on)} />
          </Svg>
        )}
      </Icon>
    );
  }
  return (
    <Icon size={size} label={label}>
      {({ color }) => (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          {sign !== '' && (
            <Defs>
              <Mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={24} height={24}>
                <Path d="M0 0h24v24H0Z" fill="#fff" />
                <Path {...drawn('#000')} />
              </Mask>
            </Defs>
          )}
          <G {...(sign === '' ? {} : { mask: `url(#${id})` })}>
            <Path d={shape} fill={color} {...rounded(color)} />
          </G>
        </Svg>
      )}
    </Icon>
  );
}

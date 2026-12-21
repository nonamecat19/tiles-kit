import type { ReactElement } from 'react';
import Svg, { Path } from 'react-native-svg';
import { Icon } from '../text/icon';

const PATHS = {
  less: 'M5 12h14',
  more: 'M12 5v14M5 12h14',
  clear: 'M6 6l12 12M18 6 6 18',
  remove: 'M7 7l10 10M17 7 7 17',
  search: 'M11 4.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13M16 16l4.5 4.5',
  down: 'M6 9l6 6 6-6',
  check: 'M5 12.5l4.5 4.5L19 7',
};

export const Glyph = ({ name, size }: { name: keyof typeof PATHS; size?: number }): ReactElement => (
  <Icon size={size}>
    <Svg viewBox="0 0 24 24">
      <Path d={PATHS[name]} />
    </Svg>
  </Icon>
);

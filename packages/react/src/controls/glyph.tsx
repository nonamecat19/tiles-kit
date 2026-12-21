import type { ReactElement } from 'react';

const PATHS = {
  less: 'M5 12h14',
  more: 'M12 5v14M5 12h14',
  clear: 'M6 6l12 12M18 6 6 18',
  search: 'M11 4.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13M16 16l4.5 4.5',
};

export const Glyph = ({ name }: { name: keyof typeof PATHS }): ReactElement => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

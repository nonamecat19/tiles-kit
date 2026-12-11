import type { ComponentProps } from 'react';

export type Tone = 'a' | 'b' | 'c' | 'd';
export type Scale = 's' | 'm' | 'l';

export interface ThemeProps extends ComponentProps<'div'> {
  name: string;
  mode?: 'light' | 'dark' | undefined;
}

export const Theme = ({ name, mode = 'light', ...rest }: ThemeProps) => (
  <div {...rest} data-theme={name} data-mode={mode} />
);

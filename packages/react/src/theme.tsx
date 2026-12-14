import type { ComponentProps, ReactElement } from 'react';
import { compileTheme } from '@tile-kit/themes';
import type { ThemeDefinition } from '@tile-kit/themes';

export interface ThemeProps extends ComponentProps<'div'> {
  theme: ThemeDefinition;
  mode?: 'light' | 'dark' | undefined;
  page?: boolean | undefined;
}

export function Theme({ theme, mode = 'light', page = false, nonce, children, ...rest }: ThemeProps): ReactElement {
  const { scope, styles } = compileTheme(theme);
  return (
    <div {...rest} data-theme={scope} data-mode={mode} data-page={page ? '' : undefined}>
      {styles.map(({ id, css }) => (
        <style key={id} href={id} precedence="tile-kit" {...(nonce === undefined ? {} : { nonce })}>
          {css}
        </style>
      ))}
      {children}
    </div>
  );
}

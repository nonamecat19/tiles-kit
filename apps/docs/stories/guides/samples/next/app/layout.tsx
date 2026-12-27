import type { ReactNode } from 'react';
import { Theme } from '@tiles-kit/react';
import '@tiles-kit/react/css';
import { masonry } from '@tiles-kit/themes';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <Theme theme={masonry} page style={{ boxSizing: 'border-box', padding: 20 }}>
          {children}
        </Theme>
      </body>
    </html>
  );
}

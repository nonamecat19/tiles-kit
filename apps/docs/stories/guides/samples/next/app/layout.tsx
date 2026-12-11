import type { ReactNode } from 'react';
import { Theme } from '@tiles-kit/react';
import '@tiles-kit/core/css';
import '@tiles-kit/components/css';
import '@tiles-kit/themes/css/base.css';
import '@tiles-kit/themes/css/masonry.css';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Theme
          name="masonry"
          style={{
            minHeight: '100vh',
            padding: 20,
            background: 'var(--tk-ground)',
            color: 'var(--tk-ink0)',
            fontFamily: 'var(--tk-font)',
          }}
        >
          {children}
        </Theme>
      </body>
    </html>
  );
}

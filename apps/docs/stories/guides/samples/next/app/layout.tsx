import type { ReactNode } from 'react';
import { Theme } from '@tile-kit/react';
import '@tile-kit/core/css';
import '@tile-kit/components/css';
import '@tile-kit/themes/css/base.css';
import '@tile-kit/themes/css/masonry.css';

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

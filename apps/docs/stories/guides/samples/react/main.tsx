import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Theme } from '@tile-kit/react';
import '@tile-kit/react/css';
import { masonry } from '@tile-kit/themes';
import { App } from './App';

createRoot(document.querySelector('#root')!).render(
  <StrictMode>
    <Theme theme={masonry} mode="light" page style={{ boxSizing: 'border-box', padding: 24 }}>
      <App />
    </Theme>
  </StrictMode>,
);

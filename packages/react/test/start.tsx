import type { ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';

export function start(node: ReactNode) {
  const root = hydrateRoot(document.getElementById('app')!, node, {
    onRecoverableError: (error) => console.error(error),
  });
  Object.assign(window, { unmount: () => root.unmount() });
}

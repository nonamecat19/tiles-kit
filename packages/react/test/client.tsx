import { hydrateRoot } from 'react-dom/client';
import { App } from './app';

const root = hydrateRoot(document.getElementById('app')!, <App />, {
  onRecoverableError: (error) => console.error(error),
});
Object.assign(window, { unmount: () => root.unmount() });

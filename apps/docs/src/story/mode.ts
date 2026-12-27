import type { Mode } from '@tiles-kit/themes';
import { addons } from 'storybook/preview-api';

const listeners = new Set<() => void>();
const start = /(?:^|;)mode:(light|dark)/.exec(new URLSearchParams(location.search).get('globals') ?? '');
let current: Mode = start?.[1] === 'dark' ? 'dark' : 'light';

const apply = ({ globals }: { globals: Record<string, unknown> }) => {
  const next: Mode = globals.mode === 'dark' ? 'dark' : 'light';
  if (next === current) return;
  current = next;
  for (const tell of listeners) tell();
};

void addons.ready().then((channel) => {
  channel.on('setGlobals', apply);
  channel.on('globalsUpdated', apply);
});

export const mode = (): Mode => current;

export function onMode(tell: () => void): () => void {
  listeners.add(tell);
  return () => void listeners.delete(tell);
}

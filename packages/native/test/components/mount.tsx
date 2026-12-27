import { StrictMode } from 'react';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { presets } from '@tiles-kit/themes';
import type { ThemeName } from '@tiles-kit/themes';
import { Theme } from '../../src/components/index';
import type { SceneOptions } from './harness';

export const log = (text: string) => ((globalThis as { log?: string[] }).log ??= []).push(text);

export function mount(scenes: Record<string, () => ReactNode>): void {
  const root = createRoot(document.getElementById('app')!);
  const show = (name: string, { theme = 'masonry', mode = 'light', bare = false }: SceneOptions) => {
    const Scene = scenes[name];
    if (!Scene) throw new Error(`no scene "${name}"`);
    flushSync(() =>
      root.render(
        <StrictMode>
          {bare ? (
            <Scene />
          ) : (
            <Theme theme={presets[theme as ThemeName]} mode={mode} page style={{ padding: 20, gap: 16 }}>
              <Scene />
            </Theme>
          )}
        </StrictMode>,
      ),
    );
  };
  Object.assign(window, { show, unmount: () => root.unmount() });
}

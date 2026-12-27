import type { Mode } from '@tiles-kit/themes';
import { addons } from 'storybook/preview-api';
import { MODES, choice, doc } from '../ui/index.ts';
import type { Field } from '../ui/index.ts';
import { disposeAll, track } from './lifecycle.ts';
import { mode as globalMode, onMode } from './mode.ts';

export interface PageContext {
  readonly mode: Mode;
  onMode(tell: (mode: Mode) => void): void;
  modeChoice(): HTMLElement;
}

export const setGlobalMode = (mode: Mode): void =>
  void addons.getChannel().emit('updateGlobals', { globals: { mode } });

export function page(build: (context: PageContext) => readonly (Node | string)[]): HTMLElement {
  const tells: ((mode: Mode) => void)[] = [];
  const choices: Field<Mode>[] = [];
  const context: PageContext = {
    get mode() {
      return globalMode();
    },
    onMode: (tell) => void tells.push(tell),
    modeChoice() {
      const made = choice('Version', MODES, globalMode(), setGlobalMode);
      choices.push(made);
      return made.element;
    },
  };
  const root = doc(globalMode(), ...build(context));
  const off = onMode(() => {
    const next = globalMode();
    root.dataset['look'] = next;
    for (const made of choices) made.set(next);
    for (const tell of tells) tell(next);
  });
  return track(root, off);
}

export const pageParameters = {
  layout: 'fullscreen',
  tilesKit: { surface: 'none', pad: false },
  controls: { disable: true },
  actions: { disable: true },
};

export const pageCleanup = () => disposeAll;

export const storyLink = (id: string): string => `./?path=/story/${id}`;

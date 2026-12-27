import type { Decorator } from '@storybook/html-vite';
import { unmount } from '../src/story/index.ts';

interface Stage {
  id: string;
  element: HTMLElement;
  args: Record<string, unknown>;
}

const stages = new WeakMap<Element, Stage>();

const same = (a: Record<string, unknown>, b: Record<string, unknown>) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((key) => Object.is(a[key], b[key]));
};

export const resetStage = ({ canvasElement, id }: { canvasElement: Element; id: string }): void => {
  if (stages.get(canvasElement)?.id === id) stages.delete(canvasElement);
  unmount(canvasElement, id);
};

export const stage: Decorator = (story, context) => {
  const { canvasElement, globals, parameters, viewMode } = context;
  const args = context.args as Record<string, unknown>;
  const options = (parameters.tilesKit ?? {}) as {
    surface?: 'lab' | 'theme' | 'none';
    pad?: boolean;
    globals?: boolean;
  };
  const last = stages.get(canvasElement);
  const known = last?.id === context.id ? last : undefined;
  const surface = options.surface ?? 'theme';
  const element = known?.element ?? document.createElement('div');
  element.className = 'tk-story';
  element.dataset.scheme = String(globals.mode);
  element.dataset.surface = surface;
  if (surface === 'none') {
    delete element.dataset.theme;
    delete element.dataset.mode;
  } else {
    element.dataset.theme = String(globals.theme);
    element.dataset.mode = String(globals.mode);
  }
  element.dataset.view = viewMode;
  element.toggleAttribute('data-pad', options.pad ?? true);
  if (known && same(known.args, args) && !options.globals && surface !== 'none') return element;
  const next = story() as string | Node;
  if (typeof next === 'string') element.innerHTML = next;
  else if (element.firstChild !== next || element.childNodes.length > 1) element.replaceChildren(next);
  stages.set(canvasElement, { id: context.id, element, args: { ...args } });
  return element;
};

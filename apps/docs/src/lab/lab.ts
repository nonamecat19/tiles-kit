import type { StoryContext } from '@storybook/html-vite';
import { h } from './dom.ts';
import type { Child } from './dom.ts';

export interface LabParts {
  label: string;
  stage: Child[];
  controls?: Child[];
  output?: Child[];
}

export const lab = ({ controls = [], stage, output = [], label }: LabParts): HTMLElement =>
  h(
    'section',
    { class: 'lab', 'aria-label': label, 'data-controls': controls.length > 0 },
    controls.length ? h('div', { class: 'lab-controls' }, ...controls) : null,
    h('div', { class: 'lab-stage' }, ...stage),
    output.length ? h('div', { class: 'lab-output' }, ...output) : null,
  );

export interface Mounted<A> {
  element: HTMLElement;
  update?(changed: Partial<A>, args: A, context: StoryContext<A>): void;
  destroy?(): void;
}

interface Entry {
  id: string;
  globals: string;
  mounted: Mounted<object>;
  args: object;
}

const entries = new WeakMap<Element, Entry>();

export function live<A extends object>(
  mount: (args: A, context: StoryContext<A>) => Mounted<A>,
): (args: A, context: StoryContext<A>) => HTMLElement {
  return (args, context) => {
    const key = context.canvasElement as Element;
    const known = entries.get(key);
    const globals = `${context.globals.theme} ${context.globals.mode}`;
    if (known && known.id !== context.id) unmount(key, known.id);
    else if (known) {
      const before = known.args as A;
      const changed = Object.fromEntries(
        Object.entries(args).filter(([name, value]) => !Object.is(before[name as keyof A], value)),
      ) as Partial<A>;
      known.args = { ...args };
      const moved = known.globals !== globals;
      known.globals = globals;
      if (moved || Object.keys(changed).length) known.mounted.update?.(changed, args, context as StoryContext<object>);
      return known.mounted.element;
    }
    const mounted = mount(args, context);
    entries.set(key, { id: context.id, globals, mounted: mounted as Mounted<object>, args: { ...args } });
    return mounted.element;
  };
}

export function unmount(canvasElement: Element, id: string): void {
  const entry = entries.get(canvasElement);
  if (entry?.id !== id) return;
  entries.delete(canvasElement);
  entry.mounted.destroy?.();
}

export function loop(tick: (dt: number, now: number) => boolean): { start(): void; stop(): void } {
  let frame = 0;
  let last = 0;
  const run = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    frame = 0;
    if (tick(dt, now)) frame = requestAnimationFrame(run);
    else last = 0;
  };
  return {
    start() {
      if (!frame) frame = requestAnimationFrame(run);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    },
  };
}

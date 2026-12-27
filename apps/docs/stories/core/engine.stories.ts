import { CHOICES, DEFAULTS } from '@tiles-kit/core';
import type { CornerStyle, LayoutName, Settings } from '@tiles-kit/core';
import {
  applyDrag,
  createModel,
  createMotion,
  dragTo,
  drop,
  frames,
  hitTile,
  openTile,
  pickUp,
  plan,
  pressKey,
  resolveSettings,
  retarget,
  select,
  setEditing,
  step,
} from '@tiles-kit/core/engine';
import type { Plan, TileSpec } from '@tiles-kit/core/engine';
import type { Meta, StoryObj } from '@storybook/html-vite';
import { expect, waitFor } from 'storybook/test';
import { choice, pickArgTypes } from '../../src/argtypes.ts';
import { facts, lab } from '../../src/lab/index.ts';
import { live, loop } from '../../src/story/index.ts';
import { button, codeBlock, h, round, segment, slider, uid } from '../../src/ui/index.ts';
import { fact, setRange } from '../../src/story/play.ts';
import { sample } from './sample.ts';

type Args = Pick<Settings, 'gap' | 'r' | 'corner' | 'layout' | 'stiff' | 'damp' | 'stretch'>;

const defaults = resolveSettings({ gap: 10, r: 26, aspect: 0.8 });

const meta: Meta<Args> = {
  title: 'Core/Engine without the DOM',
  id: 'core-engine',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' } },
  args: {
    gap: defaults.gap,
    r: defaults.r,
    corner: defaults.corner,
    layout: defaults.layout,
    stiff: defaults.stiff,
    damp: defaults.damp,
    stretch: defaults.stretch,
  },
  argTypes: {
    ...pickArgTypes('gap', 'r', 'corner', 'stiff', 'damp', 'stretch'),
    layout: choice('Layout', 'How tiles are placed into cells.', ['dense', 'flow', 'columns', 'rows'], DEFAULTS.layout),
  },
};

export default meta;

const SPECS: readonly TileSpec[] = [
  { id: 'sound', size: { w: 4, h: 3 }, cut: { br: { w: 2, h: 1 } } },
  { id: 'volume', size: { w: 2, h: 1 }, slot: 'sound' },
  { id: 'light', size: { w: 2, h: 2 } },
  { id: 'window', size: { w: 2, h: 2 } },
  { id: 'door', size: { w: 3, h: 1 } },
  { id: 'camera', size: { w: 1, h: 1 } },
];
const IDS = SPECS.map((spec) => spec.id);

export const Lab: StoryObj<Args> = {
  name: 'Lab',
  render: live<Args>((args) => {
    let settings: Settings = { ...defaults, ...args };
    let model = setEditing(createModel(), IDS, true);
    let current: Plan;
    let width = 0;
    let cols = 6;
    let drawn = 0;
    const motion = createMotion();
    const hint = uid('hint');
    const surface = h('canvas', {
      class: 'lab-surface',
      tabindex: 0,
      role: 'application',
      'aria-label': 'Wall on a canvas',
      'aria-describedby': hint,
    });
    const box = h('div', { class: 'lab-surface-box' }, surface);
    const status = h('p', { class: 'lab-note', role: 'status' });
    const readout = facts();
    const sizes = codeBlock({ label: 'Model' });
    const pen = surface.getContext('2d')!;

    const paint = () => {
      const { frames: list, changed, moving } = frames(motion, settings);
      drawn += changed.length;
      const css = getComputedStyle(surface);
      const color = (name: string) => css.getPropertyValue(name).trim() || '#888';
      const scale = devicePixelRatio;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, surface.width, surface.height);
      for (const frame of [...list].sort((a, b) => a.z - b.z)) {
        const target = current.targets.find((t) => t.id === frame.id);
        if (target?.away) continue;
        const guest = target?.host !== null;
        const path = new Path2D(frame.path);
        pen.save();
        pen.translate(frame.x + frame.w / 2, frame.y + frame.h / 2);
        pen.scale(frame.scale, frame.scale);
        pen.translate(-frame.w / 2, -frame.h / 2);
        pen.fillStyle = color(guest ? '--lab-other-soft' : '--lab-soft');
        pen.fill(path);
        pen.strokeStyle = color(guest ? '--lab-other' : '--lab-accent');
        pen.lineWidth = frame.id === model.selected ? 3 : 1.5;
        pen.stroke(path);
        pen.fillStyle = color('--lab-ink');
        pen.font = '500 15px Onest, sans-serif';
        pen.clip(path);
        pen.fillText(frame.id, 16, 28);
        pen.restore();
      }
      readout.set({ Motion: moving ? 'running' : 'settled', 'Tiles redrawn': drawn, Width: `${round(width)} px` });
    };
    const clock = loop((dt) => {
      const on = step(motion, dt, settings);
      paint();
      return on;
    });
    const aim = (jump = false, ride = false) => {
      if (!width) return;
      current = plan({ specs: SPECS, width, settings, model, cols });
      const high = Math.max(1, current.height);
      surface.width = Math.round(width * devicePixelRatio);
      surface.height = Math.round(high * devicePixelRatio);
      surface.style.height = `${high}px`;
      retarget(motion, current, settings, { jump, ride });
      sizes.set(JSON.stringify({ order: current.order, sizes: model.sizes, opened: model.opened }, null, 2));
      status.textContent = `Selected: ${model.selected ?? 'none'}. Order: ${current.order.join(', ')}.`;
      paint();
      clock.start();
    };
    const edit = (next: typeof model) => {
      model = next;
      aim();
    };
    const change = (next: Partial<Args>) => {
      settings = { ...settings, ...next };
      layout.set(settings.layout);
      corner.set(settings.corner);
      aim();
    };
    const columns = slider({
      label: 'Columns',
      value: cols,
      min: 4,
      max: 10,
      onInput: (value) => {
        cols = value;
        aim();
      },
    });
    const layout = segment<LayoutName>({
      label: 'layout',
      value: settings.layout,
      options: ['dense', 'flow', 'columns', 'rows'],
      onChange: (value) => change({ layout: value }),
    });
    const corner = segment<CornerStyle>({
      label: 'corner',
      value: settings.corner,
      options: CHOICES.corner,
      onChange: (value) => change({ corner: value }),
    });

    const spot = (event: PointerEvent) => {
      const rect = surface.getBoundingClientRect();
      return [event.clientX - rect.left, event.clientY - rect.top] as const;
    };
    surface.addEventListener('pointerdown', (event) => {
      const [x, y] = spot(event);
      const id = hitTile(motion, x, y);
      const picked = id && pickUp(motion, id, x, y);
      if (!picked) return;
      surface.setPointerCapture(event.pointerId);
      edit(select(model, picked));
    });
    surface.addEventListener('pointermove', (event) => {
      if (!motion.drag) return;
      const [x, y] = spot(event);
      const action = dragTo(motion, x, y, event.timeStamp);
      if (action) edit(applyDrag(model, current, action));
      clock.start();
    });
    const release = () => {
      if (drop(motion, settings) !== null) clock.start();
    };
    surface.addEventListener('pointerup', release);
    surface.addEventListener('pointercancel', release);
    surface.addEventListener('keydown', (event) => {
      const next = pressKey(model, current, model.selected, event.key, event.shiftKey);
      if (next === model) return;
      event.preventDefault();
      edit(next);
    });

    const nextTile = () =>
      edit(
        select(model, current.order[(current.order.indexOf(model.selected ?? '') + 1) % current.order.length] ?? null),
      );
    const resetAll = () => edit(setEditing(createModel(), IDS, true));

    const size = new ResizeObserver(([entry]) => {
      const next = Math.floor(entry!.contentRect.width);
      if (!next || next === width) return;
      const first = !width;
      width = next;
      aim(first, true);
    });
    size.observe(box);
    const colors = new MutationObserver(paint);
    const watch = requestAnimationFrame(() => {
      const root = surface.closest('.tk-story');
      if (root) colors.observe(root, { attributes: true, attributeFilter: ['data-scheme'] });
    });
    void document.fonts.ready.then(() => width && paint());

    return {
      element: lab({
        label: 'Engine without the DOM',
        controls: [
          columns.element,
          layout.element,
          corner.element,
          h(
            'div',
            { class: 'lab-row' },
            button('Next tile', nextTile),
            button('Expand or collapse', () => edit(openTile(model, model.opened === null ? model.selected : null))),
            button('Reset', resetAll, true),
          ),
        ],
        stage: [
          box,
          h(
            'p',
            { class: 'lab-note', id: hint },
            'Drag a tile to change the order. On the keyboard: arrows change the order, Shift and arrows change the size, Escape collapses the tile.',
          ),
          status,
          readout.element,
        ],
        output: [sizes.element],
      }),
      update: change,
      destroy() {
        clock.stop();
        size.disconnect();
        colors.disconnect();
        cancelAnimationFrame(watch);
      },
    };
  }),
  play: async ({ canvasElement }) => {
    const surface = canvasElement.querySelector('canvas')!;
    const order = () =>
      (JSON.parse(canvasElement.querySelector('.lab-code code')!.textContent || '{"order":[]}') as { order: string[] })
        .order;
    await waitFor(() => expect(order().length).toBe(IDS.length));
    const before = order().join();
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await expect(order().join()).not.toBe(before);
    await waitFor(() => expect(fact(canvasElement, 'Motion')).toBe('settled'), { timeout: 5000 });
    setRange(canvasElement, 'Columns', 8);
    await waitFor(() => expect(fact(canvasElement, 'Motion')).toBe('settled'), { timeout: 5000 });
    [...canvasElement.querySelectorAll('button')].find((b) => b.textContent === 'Reset')!.click();
    setRange(canvasElement, 'Columns', 6);
    await expect(order().join()).toBe(before);
  },
};

export const Code: StoryObj = {
  name: 'Run the code',
  ...sample(`
import { createModel, createMotion, frames, plan, resolveSettings, retarget, step } from 'tiles-kit/core/engine';

const settings = resolveSettings({ gap: 10, r: 20 });
const specs = [
  { id: 'a', size: { w: 2, h: 2 } },
  { id: 'b', size: { w: 2, h: 1 } },
  { id: 'c', size: { w: 1, h: 1 } },
];
const model = createModel();
const motion = createMotion();

retarget(motion, plan({ specs, width: 400, settings, model, cols: 4 }), settings, { jump: true });
retarget(motion, plan({ specs, width: 400, settings, model, cols: 3 }), settings);

let count = 0;
while (step(motion, 1 / 60, settings)) count++;

console.log('Frames until settled:', count);
for (const { id, x, y, w, h } of frames(motion, settings).frames) {
  console.log({ id, x, y, w, h });
}
`),
};

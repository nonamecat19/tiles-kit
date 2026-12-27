import type { Meta, StoryObj } from '@storybook/html-vite';
import { StrictMode, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, userEvent, waitFor } from 'storybook/test';
import { lab } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { h } from '../../src/ui/index.ts';
import { domOrder, overlaps, ready, tileOf } from '../wall/kit/play.ts';
import '../wall/kit/kit.css';
import { App } from './samples/react/App.tsx';
import { Settings } from './samples/react/Settings.tsx';
import app from './samples/react/App.tsx?raw';

const meta: Meta = {
  title: 'Guides/React',
  id: 'guides-react',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'lab' }, docs: { source: { code: app, language: 'tsx' } } },
};

export default meta;

export const Strict: StoryObj = {
  name: 'A wall in StrictMode',
  render: live(() => {
    const holder = h('div', { class: 'wb' });
    const root = createRoot(holder);
    root.render(createElement(StrictMode, null, createElement(App)));
    return { element: lab({ label: 'A wall in React', stage: [holder] }), destroy: () => root.unmount() };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    await expect(api.info()!.cols).toBe(6);
    await waitFor(() => expect(api.editing).toBe(true));
    const before = domOrder(el);
    const id = before[0]!;
    tileOf(el, id).focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(domOrder(el)[1]).toBe(id));
    await expect(document.activeElement).toBe(tileOf(el, id));
    await expect(domOrder(el)).toEqual(api.info()!.order);
    await expect(overlaps(el, api.info()!)).toEqual([]);
    await expect(el.parentElement!.querySelectorAll(':scope>[aria-live]')).toHaveLength(1);
    await expect(canvasElement).toHaveTextContent(`React state: ${domOrder(el).join(', ')}`);
  },
};

export const Overlays: StoryObj = {
  name: 'Dialog, tabs and notifications',
  render: live(() => {
    const holder = h('div', { style: 'max-width:420px' });
    const root = createRoot(holder);
    root.render(createElement(StrictMode, null, createElement(Settings)));
    return { element: lab({ label: 'Components in React', stage: [holder] }), destroy: () => root.unmount() };
  }),
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Rename' }));
    const box = canvasElement.querySelector('dialog')!;
    await waitFor(() => expect(box.open).toBe(true));
    const input = await canvas.findByLabelText('Wall name');
    await userEvent.clear(input);
    await userEvent.type(input, 'Hall{Enter}');
    await waitFor(() => expect(box.open).toBe(false), { timeout: 3000 });
    await expect(canvasElement).toHaveTextContent('Current name: Hall');
    await waitFor(() => expect(canvasElement.ownerDocument.body).toHaveTextContent('Wall renamed'));
  },
};

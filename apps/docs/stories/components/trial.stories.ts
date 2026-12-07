import type { Meta, StoryObj } from '@storybook/html-vite';
import { dialog, field } from '@tiles-kit/components';
import type { Dialog, Field } from '@tiles-kit/components';
import { wall } from '@tiles-kit/core';
import type { Wall } from '@tiles-kit/core';
import { presets } from '@tiles-kit/themes';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { live } from '../../src/lab/index.ts';
import { NAME_FIELD, PLUS, SEARCH, dialogHtml, openButton, unique } from './markup.ts';
import './trial.css';

const meta: Meta = {
  title: 'Components/Three themes',
  id: 'components-trial',
  tags: ['!autodocs'],
  parameters: { tilesKit: { surface: 'none', pad: false } },
};

export default meta;

const THEMES = ['masonry', 'device', 'keys'] as const;

const column = (theme: string, mode: string) => {
  const id = unique('trial');
  return `<section data-theme="${theme}" data-mode="${mode}" aria-label="${presets[theme]!.label}">
  <h2>${presets[theme]!.label}</h2>
  <div class="row">
    ${['a', 'b', 'c', 'd'].map((tone) => `<button type="button" data-tk="button" data-tone="${tone}">Tone ${tone}</button>`).join('')}
  </div>
  <div class="row">
    <button type="button" data-tk="button">Solid</button>
    <button type="button" data-tk="button" data-look="hot">Accent</button>
    <button type="button" data-tk="button" data-look="soft">Soft</button>
    <button type="button" data-tk="button" data-look="line">Outline</button>
    <button type="button" data-tk="button" data-look="plain">Plain</button>
  </div>
  <div class="row">
    <button type="button" data-tk="button" data-tone="c" data-scale="s">Small</button>
    <button type="button" data-tk="button" data-tone="c" data-scale="l">Large</button>
    <button type="button" data-tk="button" data-tone="a" data-icon aria-label="Add">${PLUS}</button>
    <button type="button" data-tk="button" data-tone="c" aria-busy="true"><span>Saving</span></button>
    <button type="button" data-tk="button" data-tone="c" disabled>Disabled</button>
  </div>
  <form class="stack" novalidate>
    <div data-tk="field"><label>Email</label><input data-tk="input" type="email" name="email" required placeholder="ann@example.com" autocomplete="off"><p data-part="hint">We send receipts here</p></div>
    <div data-tk="field"><label>Search</label><span data-part="box">${SEARCH}<input data-tk="input" type="search" placeholder="Tiles"><button type="button" data-tk="button" data-look="soft">Find</button></span></div>
  </form>
  <div data-wall>
    <div data-tile="form" data-size="4x3" data-tone="c"><div data-in class="fill"><div data-tk="field"><label>Name</label><input data-tk="input" value="Kitchen" autocomplete="off"></div><button type="button" data-tk="button" data-wide>Rename</button></div></div>
    <div data-tile="open" data-size="4x2" data-tone="d"><div data-in class="fill"><h3>Dialog from a tile</h3><div>${openButton(id)}</div></div></div>
  </div>
  ${dialogHtml(id, { body: NAME_FIELD })}
</section>`;
};

export const ThreeThemes: StoryObj = {
  name: 'Button, input and dialog',
  render: live((_args, context) => {
    const element = document.createElement('div');
    element.className = 'trial';
    element.innerHTML = THEMES.map((theme) => column(theme, String(context.globals.mode))).join('');
    const dialogs: Dialog[] = [...element.querySelectorAll('dialog')].map((d) => dialog(d));
    const fields: Field[] = [...element.querySelectorAll<HTMLElement>('[data-tk="field"]')].map((f) => field(f));
    let walls: Wall[] = [];
    const frame = requestAnimationFrame(() => {
      walls = [...element.querySelectorAll<HTMLElement>('[data-wall]')].map((w) => wall(w, { cols: 4, aspect: 0.8 }));
    });
    return {
      element,
      update(_changed, _all, next) {
        for (const section of element.children) (section as HTMLElement).dataset['mode'] = String(next.globals.mode);
      },
      destroy() {
        cancelAnimationFrame(frame);
        for (const one of [...dialogs, ...fields, ...walls]) one.destroy();
      },
    };
  }),
  play: async ({ canvasElement, step }) => {
    const section = canvasElement.querySelector<HTMLElement>('[data-theme="masonry"]')!;
    const view = within(section);
    const opener = view.getByRole('button', { name: 'Name the wall' });
    const box = section.querySelector('dialog')!;
    await step('The dialog opens from the button and holds focus', async () => {
      await userEvent.click(opener);
      await waitFor(() => expect(box.hasAttribute('data-moving')).toBe(false), { timeout: 4000 });
      await expect(box.contains(document.activeElement)).toBe(true);
    });
    await step('An empty required name keeps it open and shows the error', async () => {
      await userEvent.click(within(box).getByRole('button', { name: 'Save' }));
      await expect(box.open).toBe(true);
      await expect(within(box).getByLabelText('Wall name')).toHaveAttribute('aria-invalid', 'true');
    });
    await step('A name closes it and focus returns', async () => {
      await userEvent.type(within(box).getByLabelText('Wall name'), 'Hall');
      await userEvent.click(within(box).getByRole('button', { name: 'Save' }));
      await waitFor(() => expect(box.open).toBe(false), { timeout: 4000 });
      await expect(box.returnValue).toBe('save');
      await expect(document.activeElement).toBe(opener);
    });
  },
};

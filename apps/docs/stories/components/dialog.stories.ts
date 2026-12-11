import type { Meta, StoryObj } from '@storybook/html-vite';
import { dialog, field } from '@tiles-kit/components';
import type { Dialog, Field } from '@tiles-kit/components';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice, flag } from '../../src/argtypes.ts';
import { live } from '../../src/lab/index.ts';
import { NAME_FIELD, dialogHtml, openButton, unique } from './markup.ts';
import './trial.css';

interface Args {
  tone: 'a' | 'b' | 'c' | 'd';
  scale: 's' | 'm' | 'l';
  dismiss: boolean;
  content: 'text' | 'form' | 'long';
}

const LONG = Array.from(
  { length: 14 },
  (_, i) =>
    `<p data-part="text">Paragraph ${i + 1}. When the content is taller than the screen, it scrolls inside the dialog and the page behind stays still.</p>`,
).join('');
const BODY = { text: '<p data-part="text">Anyone with the link sees this name.</p>', form: NAME_FIELD, long: LONG };

const meta: Meta<Args> = {
  title: 'Components/Dialog',
  id: 'components-dialog',
  tags: ['!autodocs'],
};

export default meta;

export const Playground: StoryObj<Args> = {
  args: { tone: 'c', scale: 'm', dismiss: true, content: 'form' },
  argTypes: {
    tone: choice('Look', 'The tile tone that paints the dialog.', ['a', 'b', 'c', 'd']),
    scale: choice('Look', 'Width: 360, 480 or 720 px, but not wider than the screen.', ['s', 'm', 'l'], 'm'),
    content: choice('Content', 'What is inside.', ['text', 'form', 'long']),
    dismiss: flag('Behavior', 'A press outside closes the dialog.', true),
  },
  render: live((args) => {
    const element = document.createElement('div');
    const id = unique('dialog');
    let api: Dialog | undefined;
    let fields: Field[] = [];
    const clear = () => {
      fields.forEach((f) => f.destroy());
      api?.destroy();
    };
    const paint = (now: Args) => {
      clear();
      element.innerHTML = `<div class="demo-row">${openButton(id)}<output aria-live="polite"></output></div>${dialogHtml(id, { tone: now.tone, scale: now.scale, body: BODY[now.content] })}`;
      const box = element.querySelector('dialog')!;
      const output = element.querySelector('output')!;
      api = dialog(box, { dismiss: now.dismiss });
      fields = [...box.querySelectorAll<HTMLElement>('[data-tk="field"]')].map((f) => field(f));
      box.addEventListener('close', () => {
        output.textContent = `returnValue: ${box.returnValue || 'empty'}`;
      });
    };
    paint(args);
    return { element, update: (changed, all) => void (Object.keys(changed).length && paint(all)), destroy: clear };
  }),
  parameters: {
    docs: {
      source: {
        transform: (_: string, context: { args: Args }) =>
          `${openButton('name')}\n\n${dialogHtml('name', { tone: context.args.tone, scale: context.args.scale, body: context.args.content === 'long' ? BODY.text : BODY[context.args.content] })}`,
        language: 'html',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const opener = within(canvasElement).getByRole('button', { name: 'Name the wall' });
    const box = canvasElement.querySelector('dialog')!;
    await userEvent.click(opener);
    await waitFor(() => expect(box.open && !box.hasAttribute('data-moving')).toBe(true), { timeout: 4000 });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(box.open).toBe(false), { timeout: 4000 });
    await expect(document.activeElement).toBe(opener);
  },
};

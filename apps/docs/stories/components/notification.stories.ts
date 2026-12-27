import type { Meta, StoryObj } from '@storybook/html-vite';
import { dialog, notifications } from '@tiles-kit/components';
import type {
  Dialog,
  NotificationKind,
  NotificationMessage,
  NotificationPlace,
  Notifications,
} from '@tiles-kit/components';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { choice, flag, range } from '../../src/argtypes.ts';
import { live } from '../../src/story/index.ts';
import { dialogHtml, openButton, unique } from '../../src/showcase/markup.ts';
import { CLOSE } from './notification.sample.ts';
import './trial.css';
import './notification.css';

interface Args {
  title: string;
  text: string;
  kind: 'none' | NotificationKind;
  tone: 'a' | 'b' | 'c' | 'd';
  action: boolean;
  urgent: boolean;
  duration: number;
  place: NotificationPlace;
  max: number;
}

const ICON: Record<NotificationKind, string> = {
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18"></path><path d="M12 11v5.500M12 7.500v.01',
  done: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18"></path><path d="M8 12.500l2.800 2.800L16 9.500',
  warning: 'M12 3.500 2.500 20h19Z"></path><path d="M12 10v4.500M12 17.200v.01',
  error: 'M8.300 3h7.400L21 8.300v7.400L15.700 21H8.300L3 15.700V8.300Z"></path><path d="M9 9l6 6M15 9l-6 6',
};
const WORD: Record<NotificationKind, string> = {
  info: 'Information',
  done: 'Done',
  warning: 'Warning',
  error: 'Error',
};

const inline = (
  kind: NotificationKind,
  title: string,
  text: string,
  options: { tone?: string; close?: boolean; action?: string } = {},
) => `<div data-tk="notification"${options.tone ? ` data-tone="${options.tone}"` : ''} data-kind="${kind}">
  <svg data-part="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[kind]}"></path></svg>
  <div data-part="content">
    <p data-part="title"><span data-part="word">${WORD[kind]}: </span>${title}</p>
    <p data-part="text">${text}</p>${options.action ? `\n    <div data-part="actions"><button type="button" data-tk="button" data-look="line" data-scale="s">${options.action}</button></div>` : ''}
  </div>${options.close ? `\n  <button type="button" data-part="close" data-tk="button" data-look="plain" data-scale="s" data-icon aria-label="Close">${CLOSE}</button>` : ''}
</div>`;

const messageOf = (a: Args): NotificationMessage => ({
  title: a.title,
  text: a.text || undefined,
  kind: a.kind === 'none' ? undefined : a.kind,
  tone: a.tone,
  actions: a.action ? [{ text: 'Undo' }] : undefined,
  urgent: a.urgent,
  duration: a.duration * 1000,
});
const quote = (value: string) => `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
const code = (a: Args) => `import { notifications } from 'tiles-kit/components';

const stack = notifications({ place: '${a.place}', max: ${a.max} });

stack.show({
  title: ${quote(a.title)},${a.text ? `\n  text: ${quote(a.text)},` : ''}${a.kind !== 'none' ? `\n  kind: '${a.kind}',` : ''}
  tone: '${a.tone}',${a.action ? "\n  actions: [{ text: 'Undo', onClick: () => restore() }]," : ''}${a.urgent ? '\n  urgent: true,' : ''}
  duration: ${a.duration * 1000},
});`;

const messages = (stack: Notifications) => [
  ...stack.element.querySelectorAll<HTMLElement>('[data-tk="notification"]:not([data-closing])'),
];

const meta: Meta<Args> = {
  title: 'Components/Notification',
  id: 'components-notification',
  tags: ['!autodocs'],
};

export default meta;

const stacks = new WeakMap<HTMLElement, () => Notifications>();

export const Playground: StoryObj<Args> = {
  args: {
    title: 'Tile removed',
    text: 'The others closed the gap.',
    kind: 'done',
    tone: 'c',
    action: true,
    urgent: false,
    duration: 8,
    place: 'bottom-end',
    max: 3,
  },
  argTypes: {
    title: { control: 'text', description: 'Main text.', table: { category: 'Message', type: { summary: 'string' } } },
    text: { control: 'text', description: 'Second line.', table: { category: 'Message', type: { summary: 'string' } } },
    kind: choice(
      'Message',
      'An icon, and a word for screen readers. It does not change the color.',
      ['none', 'info', 'done', 'warning', 'error'],
      'none',
    ),
    tone: choice('Message', 'The tile tone that paints it.', ['a', 'b', 'c', 'd'], 'c'),
    action: flag('Message', 'Adds a button. A message with a button never closes by itself.', false),
    urgent: flag('Message', 'Interrupts the screen reader and does not wait in the queue.', false),
    duration: range(
      'Message',
      'Time on the screen in seconds. The option itself takes milliseconds. Zero keeps the message until it is closed.',
      [0, 20, 1],
      undefined,
      's',
    ),
    place: choice(
      'Stack',
      'Corner or edge of the screen.',
      ['top-start', 'top', 'top-end', 'bottom-start', 'bottom', 'bottom-end'],
      'bottom-end',
    ),
    max: range('Stack', 'How many are visible. The others wait.', [1, 5, 1], 3),
  },
  render: live((args) => {
    const element = document.createElement('div');
    element.innerHTML =
      '<div class="demo-row"><button type="button" data-tk="button" data-tone="b">Show a message</button><button type="button" data-tk="button" data-look="line">Close all</button></div>';
    let now = args;
    const make = () => notifications({ root: element, place: now.place, max: now.max });
    let stack = make();
    stacks.set(element, () => stack);
    const [show, clear] = element.querySelectorAll('button');
    show!.addEventListener('click', () => stack.show(messageOf(now)));
    clear!.addEventListener('click', () => stack.clear());
    return {
      element,
      update(changed, all) {
        now = all;
        if ('place' in changed) {
          stack.destroy();
          stack = make();
        } else if ('max' in changed) stack.set({ max: all.max });
      },
      destroy: () => stack.destroy(),
    };
  }),
  parameters: {
    docs: { source: { transform: (_: string, context: { args: Args }) => code(context.args), language: 'ts' } },
  },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Show a message' });
    const stack = stacks.get(button.closest('.demo-row')!.parentElement!)!();
    await userEvent.click(button);
    await waitFor(() => expect(messages(stack)).toHaveLength(1));
    await expect(messages(stack)[0]).toHaveTextContent(args.title);
    await userEvent.click(within(stack.element).getByRole('button', { name: 'Close' }));
    await expect(messages(stack)).toHaveLength(0);
    await expect(document.activeElement).toBe(button);
  },
};

export const Inline: StoryObj = {
  render: () => {
    const element = document.createElement('div');
    element.className = 'notification-demo';
    element.innerHTML = `${inline('info', 'The wall is read-only', 'Ask the owner for access to change it.')}${inline('warning', 'Storage is almost full', 'There is room for three more walls.', { tone: 'c', action: 'Free up space', close: true })}<div class="notification-tile" data-tk="surface" data-tone="a"><p>Kitchen</p>${inline('error', 'Not saved', 'The connection was lost.', { action: 'Try again' })}</div>`;
    element.addEventListener('click', (e) => {
      const close = (e.target as Element).closest('[data-part="close"]');
      close?.closest('[data-tk="notification"]')?.remove();
    });
    return element;
  },
};

export const Kinds: StoryObj = {
  render: () =>
    `<div class="notification-demo">${inline('info', 'A new version is ready', 'Reload to get it.', { tone: 'c' })}${inline('done', 'Wall saved', 'All tiles are in place.', { tone: 'c' })}${inline('warning', 'You are offline', 'Changes are kept on this device.', { tone: 'c' })}${inline('error', 'Not sent', 'The server did not answer.', { tone: 'c' })}</div>`,
};

export const Tones: StoryObj = {
  render: () =>
    `<div class="notification-demo">${['a', 'b', 'c', 'd'].map((tone) => inline('done', `Tone ${tone}`, 'All tiles are in place.', { tone, action: 'Undo' })).join('')}</div>`,
};

export const Queue: StoryObj = {
  name: 'Queue and updates',
  render: live(() => {
    const element = document.createElement('div');
    element.innerHTML =
      '<div class="demo-row"><button type="button" data-tk="button" data-tone="c" data-do="five">Show five</button><button type="button" data-tk="button" data-tone="c" data-do="update">Upload with progress</button><button type="button" data-tk="button" data-look="line" data-do="urgent">Urgent message</button><button type="button" data-tk="button" data-look="line" data-do="clear">Close all</button></div>';
    const stack = notifications({ root: element });
    const timers = new Set<number>();
    const actions: Record<string, () => void> = {
      five: () =>
        ['Hall', 'Kitchen', 'Bath', 'Garden', 'Roof'].forEach((title) =>
          stack.show({ title: `${title} saved`, kind: 'done' }),
        ),
      update: () => {
        const upload = stack.show({ title: 'Uploading the photo', kind: 'info', duration: 0 });
        const timer = window.setTimeout(() => {
          timers.delete(timer);
          upload.update({ title: 'Photo uploaded', kind: 'done', duration: 5000 });
        }, 2000);
        timers.add(timer);
      },
      urgent: () =>
        stack.show({
          title: 'Connection lost',
          text: 'Changes are kept on this device.',
          kind: 'error',
          urgent: true,
          duration: 0,
        }),
      clear: () => stack.clear(),
    };
    element.addEventListener('click', (e) =>
      actions[(e.target as Element).closest<HTMLElement>('[data-do]')?.dataset['do'] ?? '']?.(),
    );
    return {
      element,
      destroy() {
        timers.forEach((timer) => clearTimeout(timer));
        stack.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    const visible = () =>
      [...canvasElement.querySelectorAll('[data-tk="notification"]:not([data-closing]) [data-part="title"]')].map(
        (e) => e.textContent,
      );
    await userEvent.click(view.getByRole('button', { name: 'Show five' }));
    await expect(visible().length).toBeLessThanOrEqual(3);
    await expect(visible()[0]).toBe('Done: Hall saved');
    await userEvent.click(view.getByRole('button', { name: 'Close all' }));
    await expect(visible()).toHaveLength(0);
  },
};

export const WithDialog: StoryObj = {
  name: 'With a dialog',
  render: live(() => {
    const element = document.createElement('div');
    const id = unique('notification-dialog');
    element.innerHTML = `<div class="demo-row">${openButton(id)}</div>${dialogHtml(id, { body: '<p data-part="text">Messages stay above the dialog and can be used.</p><button type="button" data-tk="button" data-look="line" data-show>Show a message</button>' })}`;
    const box = element.querySelector('dialog')!;
    const api: Dialog = dialog(box);
    const stack = notifications({ root: element });
    box.querySelector('[data-show]')!.addEventListener('click', () =>
      stack.show({
        title: 'Name is free',
        text: 'No other wall uses it.',
        kind: 'info',
        actions: [{ text: 'Got it' }],
      }),
    );
    return {
      element,
      destroy() {
        stack.destroy();
        api.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    const box = canvasElement.querySelector('dialog')!;
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Name the wall' }));
    await waitFor(() => expect(box.open && !box.hasAttribute('data-moving')).toBe(true), { timeout: 4000 });
    await userEvent.click(within(box).getByRole('button', { name: 'Show a message' }));
    await userEvent.click(await within(box).findByRole('button', { name: 'Got it' }));
    await expect(box.open).toBe(true);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(box.open).toBe(false), { timeout: 4000 });
  },
};

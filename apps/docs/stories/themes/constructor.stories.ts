import type { Meta, StoryObj } from '@storybook/html-vite';
import { addons } from 'storybook/preview-api';
import { createConstructor } from '../../src/constructor/index.ts';
import type { Constructor } from '../../src/constructor/index.ts';
import { disposeAll, page, pageParameters } from '../../src/story/index.ts';
import { h, p } from '../../src/ui/index.ts';

interface Args {
  state: string;
}

const meta: Meta<Args> = {
  title: 'Constructor',
  id: 'constructor',
  tags: ['!autodocs'],
  parameters: pageParameters,
  args: { state: '' },
  argTypes: { state: { type: 'string', control: false, description: 'Encoded theme changes' } },
  beforeEach: () => () => {
    live = null;
    disposeAll();
  },
};

export default meta;

const STORY = 'constructor--playground';
let live: { root: HTMLElement; maker: Constructor } | null = null;

const link = (state: string): string => {
  const url = new URL('./', location.href);
  url.search = `?path=/story/${STORY}${state ? `&args=state:${state}` : ''}`;
  return url.href;
};

export const Playground: StoryObj<Args> = {
  name: 'Constructor',
  render: ({ state }) => {
    if (live) {
      live.maker.load(state);
      return live.root;
    }
    let maker: Constructor | undefined;
    const root = page((context) => {
      maker = createConstructor({
        state,
        mode: context.mode,
        link,
        onState: (next) =>
          void addons.getChannel().emit('updateStoryArgs', { storyId: STORY, updatedArgs: { state: next } }),
      });
      return [
        h('h1', {}, 'Constructor'),
        p(
          'Pick a preset, change it and take the code. The code contains only the differences from the preset.',
          'doc-lead',
        ),
        p('Changes are kept in the page address, so you can share the link.'),
        maker.element,
      ];
    });
    live = { root, maker: maker! };
    return root;
  },
};

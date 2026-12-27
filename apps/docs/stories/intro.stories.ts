import type { Meta, StoryObj } from '@storybook/html-vite';
import { addons } from 'storybook/preview-api';
import { expect } from 'storybook/test';
import { demoWall } from '../src/demo/index.ts';
import { live, setGlobalMode } from '../src/story/index.ts';
import { overlaps, ready } from './wall/kit/play.ts';
import { followStage } from './wall/kit/tools.ts';

const meta: Meta = {
  title: 'Introduction',
  id: 'intro',
  tags: ['!autodocs'],
  parameters: { tilesKit: { pad: false }, controls: { disable: true } },
};

export default meta;

export const Live: StoryObj = {
  name: 'Live wall',
  render: live(() => {
    const demo = demoWall({
      frame: 'small',
      onMode: setGlobalMode,
      onTheme: (theme) => addons.getChannel().emit('updateGlobals', { globals: { theme } }),
    });
    const stop = followStage(demo, (theme, mode) => {
      demo.demo.setTheme(theme);
      demo.demo.setMode(mode);
    });
    return {
      element: demo,
      destroy() {
        stop();
        demo.demo.destroy();
      },
    };
  }),
  play: async ({ canvasElement }) => {
    const { el, api } = await ready(canvasElement);
    await expect(overlaps(el, api.info()!)).toEqual([]);
  },
};

import type { StoryObj } from '@storybook/html-vite';
import { lab, runnable } from '../../src/lab/index.ts';
import { live } from '../../src/story/index.ts';
import { runsClean } from '../../src/story/play.ts';

export const sample = (code: string): StoryObj => ({
  argTypes: {},
  parameters: { controls: { disable: true } },
  render: live(() => ({
    element: lab({ label: 'Code sample', stage: [runnable({ label: 'You can edit the code', code }).element] }),
  })) as NonNullable<StoryObj['render']>,
  play: runsClean,
});

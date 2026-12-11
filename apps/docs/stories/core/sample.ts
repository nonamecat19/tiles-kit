import type { StoryObj } from '@storybook/html-vite';
import { lab, live, runnable } from '../../src/lab/index.ts';
import { runsClean } from '../../src/lab/play.ts';

export const sample = (code: string): StoryObj => ({
  argTypes: {},
  parameters: { controls: { disable: true } },
  render: live(() => ({
    element: lab({ label: 'Code sample', stage: [runnable({ label: 'You can edit the code', code }).element] }),
  })) as NonNullable<StoryObj['render']>,
  play: runsClean,
});

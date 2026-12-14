import type { Meta, StoryObj } from '@storybook/html-vite';
import { pageCleanup, pageParameters } from '../../src/story/index.ts';
import { themePage } from './theme-page.ts';

const meta: Meta = {
  title: 'Themes/Presets',
  id: 'themes-presets',
  tags: ['!autodocs'],
  parameters: pageParameters,
  beforeEach: pageCleanup,
};

export default meta;

export const Masonry: StoryObj = { ...themePage('masonry'), name: 'Masonry' };
export const Pearl: StoryObj = { ...themePage('pearl'), name: 'Pearl' };
export const Noon: StoryObj = { ...themePage('noon'), name: 'Noon' };
export const Device: StoryObj = { ...themePage('device'), name: 'Device' };
export const Porcelain: StoryObj = { ...themePage('porcelain'), name: 'Porcelain' };
export const Silicone: StoryObj = { ...themePage('silicone'), name: 'Silicone' };
export const Tickets: StoryObj = { ...themePage('tickets'), name: 'Tickets' };
export const Remote: StoryObj = { ...themePage('remote'), name: 'Remote' };
export const Paper: StoryObj = { ...themePage('paper'), name: 'E-paper' };
export const Keys: StoryObj = { ...themePage('keys'), name: 'Keys' };
export const Silence: StoryObj = { ...themePage('silence'), name: 'Silence' };
export const Flaps: StoryObj = { ...themePage('flaps'), name: 'Flaps' };
export const Tone: StoryObj = { ...themePage('tone'), name: 'Tone' };

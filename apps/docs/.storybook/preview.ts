import type { Preview } from '@storybook/html-vite';
import { presets } from '@tiles-kit/themes';
import '@tiles-kit/core/css';
import '@tiles-kit/themes/css/all.css';
import '@tiles-kit/components/css';
import './fonts.ts';
import '../src/lab/lab.css';
import './preview.css';
import { Container } from './docs.ts';
import { resetStage, stage } from './stage.ts';

const preview: Preview = {
  tags: ['autodocs'],
  initialGlobals: { theme: 'masonry', mode: 'light' },
  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Wall theme',
      toolbar: {
        title: 'Theme',
        icon: 'paintbrush',
        dynamicTitle: true,
        items: Object.values(presets).map(({ name, label }) => ({ value: name, title: label ?? name })),
      },
    },
    mode: {
      name: 'Mode',
      description: 'Light or dark mode',
      toolbar: {
        title: 'Mode',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
        ],
      },
    },
  },
  parameters: {
    layout: 'fullscreen',
    htmlLang: 'en',
    backgrounds: { disable: true },
    controls: { expanded: true, sort: 'none' },
    viewport: {
      options: Object.fromEntries(
        [
          [390, 844, 'Phone', 'mobile'],
          [768, 1024, 'Tablet', 'tablet'],
          [1280, 800, 'Laptop', 'desktop'],
          [1920, 1080, 'Desktop', 'desktop'],
        ].map(([width, height, name, type]) => [
          `w${width}`,
          { name: `${name}, ${width}`, type, styles: { width: `${width}px`, height: `${height}px` } },
        ]),
      ),
    },
    docs: { container: Container, toc: { headingSelector: 'h2, h3', title: 'On this page' } },
  },
  beforeEach: (context) => () => resetStage(context),
  decorators: [stage],
};

export default preview;

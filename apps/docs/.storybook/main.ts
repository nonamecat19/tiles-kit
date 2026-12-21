import type { StorybookConfig } from '@storybook/html-vite';
import remarkGfm from 'remark-gfm';
import { alias, tileKit } from './tile-kit.ts';

const config: StorybookConfig = {
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.ts'],
  storySorts: [
    {
      order: [
        'Introduction',
        'Guides',
        [
          'Quick start',
          'HTML without a build',
          'Adding a theme',
          'React',
          'Next.js',
          'Vue',
          'Expo and React Native',
          'Accessibility',
          'Performance',
          'Limits and known issues',
        ],
        'Core',
        ['Outline', 'Radii', 'Layouts', 'Breakpoints', 'Springs', 'Engine without the DOM'],
        'Wall',
        [
          'Playground',
          'Sizes and breakpoints',
          'Cuts and slots',
          'Corners and seams',
          'Layouts',
          'Motion',
          'Editing',
          'Expanding a tile',
          'Saving',
          'Lifecycle',
          'API',
        ],
        'Materials',
        'Components',
        [
          'Three themes',
          'All components',
          'Button',
          'Input',
          'Textarea',
          'Select',
          'Checkbox',
          'Switch',
          'Slider',
          'Stepper',
          'Range',
          'Tags',
          'Search',
          'Rating',
          'File',
          'Segments',
          'Dialog',
          'Sheet',
          'Menu',
          'Popover',
          'Disclosure',
          'Tabs',
          'Tooltip',
          'Notification',
          'Progress',
          'List',
          'Bar chart',
          'Donut chart',
          'Badge',
          'Chip',
          'Avatar',
          'Card',
          'Header',
          'Stat',
          'Loading',
          'Notice',
        ],
        'Themes',
        ['Overview', 'Showcase', 'Variables', 'Your own theme', 'Presets'],
        'Constructor',
      ],
    },
  ],
  addons: [
    {
      name: '@storybook/addon-docs',
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
    '@storybook/addon-a11y',
  ],
  framework: '@storybook/html-vite',
  core: { disableTelemetry: true, enableCrashReports: false, disableWhatsNewNotifications: true },
  viteFinal: (vite) => ({
    ...vite,
    plugins: [tileKit(), ...(vite.plugins ?? [])],
    resolve: {
      ...vite.resolve,
      alias: [
        ...alias,
        ...(Array.isArray(vite.resolve?.alias)
          ? vite.resolve.alias
          : Object.entries(vite.resolve?.alias ?? {}).map(([find, replacement]) => ({
              find,
              replacement: String(replacement),
            }))),
      ],
    },
    build: { ...vite.build, chunkSizeWarningLimit: 4000 },
  }),
};

export default config;

import { create } from 'storybook/theming/create';

const common = {
  brandTitle: 'tiles-kit',
  brandTarget: '_self' as const,
  fontBase: '"Onest", system-ui, "Segoe UI", sans-serif',
  fontCode: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
  appBorderRadius: 6,
  inputBorderRadius: 5,
};

export const light = create({
  ...common,
  base: 'light',
  colorPrimary: '#1F6F54',
  colorSecondary: '#1F6F54',
  appBg: '#F1F3F2',
  appContentBg: '#FFFFFF',
  appPreviewBg: '#FFFFFF',
  appBorderColor: '#D9DEDB',
  textColor: '#16211C',
  textMutedColor: '#56635C',
  barBg: '#FFFFFF',
  barTextColor: '#56635C',
  barSelectedColor: '#1F6F54',
  barHoverColor: '#1F6F54',
  inputBg: '#FFFFFF',
  inputBorder: '#BFC8C3',
  inputTextColor: '#16211C',
});

export const dark = create({
  ...common,
  base: 'dark',
  colorPrimary: '#6CC3A0',
  colorSecondary: '#6CC3A0',
  appBg: '#121614',
  appContentBg: '#171C19',
  appPreviewBg: '#171C19',
  appBorderColor: '#313A35',
  textColor: '#E6ECE8',
  textMutedColor: '#9AA8A0',
  barBg: '#171C19',
  barTextColor: '#9AA8A0',
  barSelectedColor: '#6CC3A0',
  barHoverColor: '#6CC3A0',
  inputBg: '#121614',
  inputBorder: '#46524C',
  inputTextColor: '#E6ECE8',
});

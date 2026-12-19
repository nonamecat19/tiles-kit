import '@tile-kit/themes/css/masonry.css';
import theme from '@tile-kit/themes/json/tone.json';
import { masonry } from '@tile-kit/themes';
import type { ResolvedTheme, ThemeDefinition } from '@tile-kit/themes';
import { applyTheme } from '@tile-kit/themes/dom';

export const light: ResolvedTheme = theme.light;
export const dark: ResolvedTheme = theme.dark;
export const source: ThemeDefinition = theme.theme;
export const applied = applyTheme(document.body, { theme: masonry });

// @ts-expect-error
applyTheme(document.body, { theme: 'masonry' });
// @ts-expect-error
export const typo: ThemeDefinition = { ...masonry, wall: { gpa: 4 } };
// @ts-expect-error
export const mode: ResolvedTheme['mode'] = 'dusk';

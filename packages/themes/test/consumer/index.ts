import '@tiles-kit/themes/css/masonry.css';
import theme from '@tiles-kit/themes/json/tone.json';
import { masonry } from '@tiles-kit/themes';
import type { ResolvedColor, ResolvedTheme, StatusLook, ThemeDefinition } from '@tiles-kit/themes';
import { applyTheme } from '@tiles-kit/themes/dom';

export const light: ResolvedTheme = theme.light;
export const dark: ResolvedTheme = theme.dark;
export const source: ThemeDefinition = theme.theme;
export const failed: { fill: ResolvedColor; on: ResolvedColor } = theme.light.tones.a.tile.status.error;
export const status: StatusLook = { error: '#a00', onError: '#fff' };
export const applied = applyTheme(document.body, { theme: masonry });

// @ts-expect-error
applyTheme(document.body, { theme: 'masonry' });
// @ts-expect-error
export const typo: ThemeDefinition = { ...masonry, wall: { gpa: 4 } };
// @ts-expect-error
export const mode: ResolvedTheme['mode'] = 'dusk';

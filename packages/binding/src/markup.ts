import type { NotificationKind, Scale, StatusKind, Tone } from '@tiles-kit/components';

export const GLYPHS = {
  less: 'M5 12h14',
  more: 'M12 5v14M5 12h14',
  clear: 'M6 6l12 12M18 6 6 18',
  remove: 'M7 7l10 10M17 7 7 17',
  search: 'M11 4.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13M16 16l4.5 4.5',
  danger: 'M12 3.500 2.500 20h19ZM12 10v4.500M12 17.200v.01',
} as const;

export type GlyphName = keyof typeof GLYPHS;

export interface ButtonLook {
  look?: 'hot' | 'soft' | 'line' | 'plain' | undefined;
  kind?: StatusKind | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  icon?: boolean | undefined;
  busy?: boolean | undefined;
  pressed?: boolean | undefined;
}

export const buttonMarks = ({ look, kind, tone, scale, icon }: ButtonLook) => ({
  'data-tk': 'button',
  'data-look': look,
  'data-kind': kind,
  'data-tone': kind ? undefined : tone,
  'data-scale': scale,
  'data-icon': icon ? '' : undefined,
});

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export const headerScale = (level: HeadingLevel): Scale => (level === 1 ? 'l' : level === 2 ? 'm' : 's');

export const KIND_WORDS: Readonly<Record<NotificationKind, string>> = {
  info: 'Information',
  done: 'Done',
  warning: 'Warning',
  error: 'Error',
};

export const ratingWords = (value: number, max: number): string => `${value} of ${max}`;

export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/);
  const ends = words.length > 1 ? [words[0]!, words.at(-1)!] : words;
  return ends
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
}

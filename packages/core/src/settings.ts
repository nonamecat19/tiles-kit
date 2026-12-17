export const CHOICES = {
  corner: ['round', 'squircle', 'bevel'],
  joint: ['equal', 'gap'],
  nest: ['cut', 'inset', 'plain'],
  seat: ['concentric', 'round'],
  layout: ['dense', 'flow', 'columns', 'rows', 'areas', 'rail'],
  travel: ['glide', 'lift', 'fold'],
} as const;

export type CornerStyle = (typeof CHOICES)['corner'][number];
export type Joint = (typeof CHOICES)['joint'][number] | number;
export type Nest = (typeof CHOICES)['nest'][number];
export type Seat = (typeof CHOICES)['seat'][number];
export type LayoutName = (typeof CHOICES)['layout'][number];
export type Travel = (typeof CHOICES)['travel'][number];

export interface Settings {
  gap: number;
  r: number;
  corner: CornerStyle;
  joint: Joint;
  nest: Nest;
  inset: number;
  seat: Seat;
  layout: LayoutName;
  fill: boolean;
  aspect: number;
  cell: number;
  rows: number;
  stiff: number;
  damp: number;
  stretch: number;
  stagger: number;
  travel: Travel;
  quant: number;
  tilt: number;
  ring: number;
}

export type SettingsPart = { [K in keyof Settings]?: Settings[K] | undefined };

export type MotionSettings = Pick<
  Settings,
  'corner' | 'stiff' | 'damp' | 'stretch' | 'travel' | 'quant' | 'tilt' | 'ring'
>;

export type Breaks = Readonly<Record<number, number>>;

export const DEFAULTS: Readonly<Settings> = {
  gap: 12,
  r: 24,
  corner: 'round',
  joint: 'equal',
  nest: 'cut',
  inset: 12,
  seat: 'concentric',
  layout: 'dense',
  fill: false,
  aspect: 1,
  cell: 0,
  rows: 4,
  stiff: 180,
  damp: 0.82,
  stretch: 0.6,
  stagger: 0,
  travel: 'glide',
  quant: 0,
  tilt: 0,
  ring: 1.5,
};

export const BREAKS: Breaks = { 0: 4, 560: 6, 740: 8, 1000: 12, 1500: 16 };

export const SETTING_NAMES = Object.keys(DEFAULTS) as (keyof Settings)[];

const WORDS: { readonly [K in keyof Settings]?: readonly string[] } = CHOICES;

export function resolveSettings(partial: SettingsPart = {}): Settings {
  const given = Object.entries(partial).filter(([, value]) => value !== undefined);
  return { ...DEFAULTS, ...(Object.fromEntries(given) as Partial<Settings>) };
}

export function isSetting(name: keyof Settings, value: unknown): boolean {
  if (name === 'fill') return typeof value === 'boolean';
  if (typeof value === 'string') return WORDS[name]?.includes(value) ?? false;
  return Number.isFinite(value) && (!WORDS[name] || name === 'joint');
}

export function parseSetting(name: keyof Settings, raw: string): Settings[keyof Settings] | undefined {
  const text = raw.trim();
  if (name === 'fill') return text !== '0' && text !== 'false';
  if (WORDS[name]?.includes(text)) return text as Settings[keyof Settings];
  if (WORDS[name] && name !== 'joint') return undefined;
  const n = parseFloat(text);
  return Number.isFinite(n) ? n : undefined;
}

export function columnsFor(width: number, breaks: Breaks = BREAKS): number {
  const from = Math.max(
    0,
    ...Object.keys(breaks)
      .map(Number)
      .filter((n) => n <= width),
  );
  return breaks[from] || 4;
}

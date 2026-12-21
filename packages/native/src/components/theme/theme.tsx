import { createContext, useContext, useMemo } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View, useColorScheme } from 'react-native';
import type { ViewProps } from 'react-native';
import type { ThemeDefinition, Tone } from '@tile-kit/themes';
import { useMedia, useReducedMotion } from './preferences';
import { themeValues } from './skin';
import type { Skin, ThemeValues } from './skin';

export type FontFace = string | ((weight: number) => string);
export interface ThemeFonts {
  text?: FontFace | undefined;
  num?: FontFace | undefined;
}

export interface ThemeState extends Omit<ThemeValues, 'plain'> {
  tone: Tone | undefined;
  skin: Skin;
  ink: string;
  size: number;
  inner: number;
  nested: boolean;
  fonts: ThemeFonts;
  reducedMotion: boolean;
  forcedColors: boolean;
}

interface Shared {
  values: ThemeValues;
  fonts: ThemeFonts;
  reducedMotion: boolean;
  forcedColors: boolean;
}

interface Place {
  tone: Tone | undefined;
  ink: string;
  size: number;
  inner: number;
  nested: boolean;
}

const SharedContext = createContext<Shared | null>(null);
const PlaceContext = createContext<Place | null>(null);
const NO_FONTS: ThemeFonts = {};

export const skinFor = (values: ThemeValues, tone: Tone | undefined): Skin =>
  tone ? values.tones[tone] : values.plain;
export const innerRadius = (r: number, pad: number): number => Math.max(0, r - pad);

export function useTheme(tone?: Tone): ThemeState {
  const shared = useContext(SharedContext);
  const place = useContext(PlaceContext);
  if (!shared || !place) throw new Error('tile-kit: put this component into <Theme theme={…}>');
  return useMemo(() => {
    const { values, ...rest } = shared;
    const { plain: _plain, ...open } = values;
    const own = tone ?? place.tone;
    const skin = skinFor(values, own);
    return { ...open, ...rest, ...place, tone: own, skin, ink: tone ? skin.ink : place.ink };
  }, [shared, place, tone]);
}

export interface ScopeProps {
  tone?: Tone | undefined;
  ink?: string | undefined;
  size?: number | undefined;
  inner?: number | undefined;
  children?: ReactNode;
}

export function Scope({ tone, ink, size, inner, children }: ScopeProps): ReactElement {
  const now = useTheme(tone);
  const place = useMemo(
    () => ({
      tone: now.tone,
      ink: ink ?? now.ink,
      size: size ?? now.size,
      inner: inner ?? now.inner,
      nested: now.nested || inner !== undefined,
    }),
    [now, ink, size, inner],
  );
  return <PlaceContext value={place}>{children}</PlaceContext>;
}

export interface ThemeProps extends ViewProps {
  theme: ThemeDefinition;
  mode?: 'light' | 'dark' | 'system' | undefined;
  page?: boolean | undefined;
  fonts?: ThemeFonts | undefined;
}

export function Theme({
  theme,
  mode = 'light',
  page = false,
  fonts,
  style,
  children,
  ...rest
}: ThemeProps): ReactElement {
  const scheme = useColorScheme();
  const above = useContext(SharedContext);
  const reducedMotion = useReducedMotion();
  const forcedColors = useMedia('forced-colors: active');
  const values = themeValues(theme, mode === 'system' ? (scheme === 'dark' ? 'dark' : 'light') : mode);
  const faces = fonts ?? above?.fonts ?? NO_FONTS;
  const shared = useMemo(
    () => ({ values, fonts: faces, reducedMotion, forcedColors }),
    [values, faces, reducedMotion, forcedColors],
  );
  const place = useMemo(
    () => ({
      tone: undefined,
      ink: values.page.ink,
      size: values.type.size,
      inner: innerRadius(values.wall.r, values.plain.pad),
      nested: false,
    }),
    [values],
  );
  return (
    <SharedContext value={shared}>
      <PlaceContext value={place}>
        <View {...rest} style={[page && { flex: 1, backgroundColor: values.page.ground }, style]}>
          {children}
        </View>
      </PlaceContext>
    </SharedContext>
  );
}

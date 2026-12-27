import { createContext, useContext, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { View, useColorScheme } from 'react-native';
import type { GestureResponderEvent, HostInstance, ViewProps } from 'react-native';
import type { ThemeDefinition, Tone } from '@tiles-kit/themes';
import { LayerHost, hideShown, useLayer } from '../overlays/layer';
import { forgetPress } from '../overlays/source';
import { isRtl, onWeb, webOnly } from '../web';
import { useMedia, useReducedMotion } from './preferences';
import { themeValues } from './skin';
import type { Skin, ThemeValues } from './skin';

export type FontFace = string | ((weight: number) => string);
type Untoned = 'plain' | 'tile' | 'guest' | 'guests';
export type TileKind = 'tile' | 'guest';
export interface ThemeFonts {
  text?: FontFace | undefined;
  num?: FontFace | undefined;
}

export interface ThemeState extends Omit<ThemeValues, Untoned> {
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
  guest: boolean;
}

const SharedContext = createContext<Shared | null>(null);
const PlaceContext = createContext<Place | null>(null);
const NO_FONTS: ThemeFonts = {};

export const skinFor = (values: ThemeValues, tone: Tone | undefined, guest = false): Skin =>
  tone ? values[guest ? 'guests' : 'tones'][tone] : values.plain;
export const innerRadius = (r: number, pad: number): number => Math.max(0, r - pad);

export function useTheme(tone?: Tone, kind?: TileKind): ThemeState {
  const shared = useContext(SharedContext);
  const place = useContext(PlaceContext);
  if (!shared || !place) throw new Error('tiles-kit: put this component into <Theme theme={…}>');
  return useMemo(() => {
    const { values, ...rest } = shared;
    const { plain: _plain, tile: _tile, guest: _guest, guests: _guests, ...open } = values;
    const { guest, ...at } = place;
    const own = tone ?? place.tone;
    const isGuest = kind ? kind === 'guest' : tone === undefined && guest;
    const skin = kind && !own ? values[kind] : skinFor(values, own, isGuest);
    return { ...open, ...rest, ...at, tone: own, skin, ink: tone || kind ? skin.ink : place.ink };
  }, [shared, place, tone, kind]);
}

export function useCarry(): (node: ReactNode) => ReactElement {
  const shared = useContext(SharedContext);
  const place = useContext(PlaceContext);
  return (node) => (
    <SharedContext value={shared}>
      <PlaceContext value={place}>{node}</PlaceContext>
    </SharedContext>
  );
}

export interface ScopeProps {
  tone?: Tone | undefined;
  ink?: string | undefined;
  size?: number | undefined;
  inner?: number | undefined;
  kind?: TileKind | undefined;
  children?: ReactNode;
}

export function Scope({ tone, ink, size, inner, kind, children }: ScopeProps): ReactElement {
  const now = useTheme(tone, kind);
  const around = useContext(PlaceContext)!.guest;
  const guest = kind ? kind === 'guest' : tone === undefined && around;
  const place = useMemo(
    () => ({
      tone: now.tone,
      ink: ink ?? now.ink,
      size: size ?? now.size,
      inner: inner ?? now.inner,
      nested: now.nested || inner !== undefined,
      guest,
    }),
    [now, ink, size, inner, guest],
  );
  return <PlaceContext value={place}>{children}</PlaceContext>;
}

export interface ThemeProps extends Omit<ViewProps, 'ref'> {
  ref?: Ref<HostInstance> | undefined;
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
  ref,
  onStartShouldSetResponderCapture,
  ...rest
}: ThemeProps): ReactElement {
  const inLayer = useLayer() !== null;
  const host = useRef<HostInstance>(null);
  const [isBackward, setBackward] = useState(false);
  useImperativeHandle(ref, () => host.current!, []);
  useLayoutEffect(() => {
    if (onWeb) setBackward(isRtl(host.current));
  }, []);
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
      guest: false,
    }),
    [values],
  );
  const touched = (event: GestureResponderEvent) => {
    hideShown();
    forgetPress();
    return onStartShouldSetResponderCapture?.(event) ?? false;
  };
  return (
    <SharedContext value={shared}>
      <PlaceContext value={place}>
        <View
          {...(isBackward ? webOnly({ dir: 'rtl' }) : {})}
          {...rest}
          ref={host}
          onStartShouldSetResponderCapture={touched}
          style={[page && { flex: 1, backgroundColor: values.page.ground }, style]}
        >
          {inLayer ? children : <LayerHost>{children}</LayerHost>}
        </View>
      </PlaceContext>
    </SharedContext>
  );
}

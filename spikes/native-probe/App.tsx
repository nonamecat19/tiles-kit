import { Canvas, Picture, Skia, createPicture } from '@shopify/react-native-skia';
import { InterTight_500Medium, useFonts } from '@expo-google-fonts/inter-tight';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { createModel, plan, reorder, resolveSettings } from '@tiles-kit/core/pure';
import { createMotion, dragTo, drop, frames, hitTile, pickUp, retarget, step } from '@tiles-kit/core/worklet';
import type { Frame } from '@tiles-kit/core/worklet';
import { paintAll, paintScene } from './src/paint';
import type { Look, Scene, ShadowMode } from './src/paint';
import { themes } from './src/themes';
import type { Theme } from './src/themes';
import { demo, many } from './src/wall';
import type { Spec } from './src/wall';

const M = 48;
const LIFTED = 4;

interface Options {
  theme: string;
  text: boolean;
  shadow: ShadowMode;
  rim: boolean;
  bench: boolean;
  glass: boolean;
  n: number;
}

const read = (url: string | null): Options => {
  const q = Object.fromEntries((url?.split('?')[1] ?? '').split('&').map((p) => p.split('=')));
  return {
    theme: themes[q.theme] ? q.theme : 'masonry',
    text: q.text !== '0',
    shadow: (q.sh as ShadowMode) || 'filter',
    rim: q.rim !== '0',
    bench: q.bench === '1',
    glass: q.glass === '1',
    n: Number(q.n) || 14,
  };
};

const report = (line: string) => console.log(`TILES-KIT ${line}`);

function Content({ spec, theme, index }: { spec: Spec; theme: Theme; index: SharedValue<Record<string, Frame>> }) {
  const id = spec.id;
  const style = useAnimatedStyle(() => {
    const f = index.value[id];
    return f
      ? {
          width: f.w,
          height: f.h,
          zIndex: f.z >= LIFTED ? f.z + 1 : f.z,
          transform: [{ translateX: f.x }, { translateY: f.y }, { scale: f.scale }],
        }
      : {};
  });
  const color = theme.ink[spec.tone]!;
  const small = spec.slot || spec.size.includes('x1');
  return (
    <Animated.View
      style={[
        styles.tile,
        {
          padding: small ? 0 : theme.pad,
          justifyContent: small ? 'center' : 'space-between',
          alignItems: small ? 'center' : 'flex-start',
        },
        style,
      ]}
    >
      {spec.big ? <Text style={[styles.big, { color }]}>{spec.big}</Text> : null}
      <Text style={[styles.label, { color }]}>{spec.label}</Text>
    </Animated.View>
  );
}

function Wall({ options, width }: { options: Options; width: number }) {
  const theme = themes[options.theme]!;
  const specs = useMemo(() => (options.n === 14 ? demo : many(options.n)), [options.n]);
  const [cols, setCols] = useState(4);
  const [model, setModel] = useState(createModel);
  const settings = useMemo(
    () =>
      resolveSettings({
        gap: theme.gap,
        r: theme.r,
        corner: theme.corner,
        stiff: theme.stiff,
        damp: theme.damp,
        stretch: theme.stretch,
        stagger: theme.stagger,
        ring: theme.ring,
      }),
    [theme],
  );
  const target = useMemo(() => plan({ specs, width, settings, model, cols }), [specs, width, settings, model, cols]);
  const looks = useMemo(
    () =>
      Object.fromEntries(
        specs.map((s): [string, Look] => [s.id, { tone: s.tone, glass: options.glass && s.id.startsWith('sky') }]),
      ),
    [specs, options.glass],
  );
  const state = useSharedValue(createMotion());
  const out = useSharedValue<Frame[]>([]);
  const index = useSharedValue<Record<string, Frame>>({});
  const stats = useSharedValue({ n: 0, engine: 0, worst: 0, late: 0, span: 0, paint: 0, painted: 0 });
  const first = useRef(true);
  const [height, setHeight] = useState(target.height);
  useEffect(() => setHeight((h) => Math.max(h, target.height)), [target.height]);

  const loopRef = useRef<{ setActive(on: boolean): void } | null>(null);
  const sleep = useCallback(() => loopRef.current?.setActive(false), []);
  const wake = useCallback(() => loopRef.current?.setActive(true), []);
  const loop = useFrameCallback((info) => {
    'worklet';
    const dt = (info.timeSincePreviousFrame ?? 16) / 1000;
    const t0 = performance.now();
    const s = state.value;
    const on = step(s, dt, settings);
    const set = frames(s, settings);
    out.value = set.frames;
    index.value = Object.fromEntries(set.frames.map((f) => [f.id, f]));
    const spent = performance.now() - t0;
    const c = stats.value;
    c.n++;
    c.engine += spent;
    c.worst = Math.max(c.worst, spent);
    c.span += dt * 1000;
    if (dt > 0.025) c.late++;
    if (c.n >= 180 || !on) {
      scheduleOnRN(
        report,
        `${on ? 'run' : 'rest'} n=${c.n} engine=${(c.engine / c.n).toFixed(2)}ms worst=${c.worst.toFixed(2)}ms record=${(c.paint / Math.max(1, c.painted)).toFixed(2)}ms interval=${(c.span / c.n).toFixed(2)}ms late=${c.late}`,
      );
      stats.value = { n: 0, engine: 0, worst: 0, late: 0, span: 0, paint: 0, painted: 0 };
    }
    if (!on) scheduleOnRN(sleep);
  }, false);
  loopRef.current = loop;

  useEffect(() => {
    const jump = first.current;
    first.current = false;
    scheduleOnUI(() => {
      'worklet';
      const s = state.value;
      retarget(s, target, settings, jump);
      const set = frames(s, settings);
      out.value = set.frames;
      index.value = Object.fromEntries(set.frames.map((f) => [f.id, f]));
    });
    if (!jump) wake();
  }, [target, settings]);

  useEffect(() => {
    if (!options.bench) return;
    const id = setInterval(() => setCols((c) => (c === 4 ? 6 : 4)), 900);
    return () => clearInterval(id);
  }, [options.bench]);

  const scene = useMemo((): Scene | null => {
    if (!options.glass) return null;
    const H = height;
    const w = width;
    return {
      width: w,
      height: H,
      bands: [
        { path: `M0 0H${w}V${H}H0Z`, color: '#0F4148' },
        {
          path: `M0 ${H * 0.47}C${w * 0.19} ${H * 0.33} ${w * 0.36} ${H * 0.57} ${w * 0.56} ${H * 0.48}S${w * 0.88} ${H * 0.35} ${w} ${H * 0.44}V${H}H0Z`,
          color: '#964A32',
        },
      ],
    };
  }, [options.glass, width, height]);

  const { shadow, rim } = options;
  const view = Math.min(height, useWindowDimensions().height);
  const [held, setHeld] = useState(false);
  const picture = useDerivedValue(() => {
    const t0 = performance.now();
    const all = out.value;
    const p = createPicture((canvas) => {
      'worklet';
      canvas.translate(M, M);
      if (scene) paintScene(Skia, canvas, scene);
      paintAll(
        Skia,
        canvas,
        all.filter((f) => f.z < LIFTED && f.y < view + M && f.y + f.h > -M),
        looks,
        theme,
        shadow,
        rim,
      );
    });
    stats.value.paint += performance.now() - t0;
    stats.value.painted++;
    return p;
  });

  const lifted = useDerivedValue(() => {
    const up = out.value.filter((f) => f.z >= LIFTED);
    return createPicture((canvas) => {
      'worklet';
      canvas.translate(M, M);
      if (up.length) paintAll(Skia, canvas, up, looks, theme, shadow === 'none' ? 'none' : 'filter', rim);
    });
  });

  const ids = useMemo(() => specs.map((s) => s.id), [specs]);
  const move = useCallback(
    (id: string, to: string) => {
      report(`reorder ${id} -> ${to}`);
      setModel((m) => reorder(m, ids, id, to));
    },
    [ids],
  );

  const pan = Gesture.Pan()
    .activateAfterLongPress(180)
    .onStart((e) => {
      const id = hitTile(state.value, e.x, e.y);
      if (!id) return;
      pickUp(state.value, id, e.x, e.y);
      scheduleOnRN(setHeld, true);
      scheduleOnRN(wake);
    })
    .onUpdate((e) => {
      const action = dragTo(state.value, e.x, e.y, performance.now());
      if (action?.type === 'reorder') scheduleOnRN(move, action.id, action.to);
    })
    .onFinalize(() => {
      if (drop(state.value, settings)) {
        scheduleOnRN(wake);
        scheduleOnRN(setHeld, false);
      }
    });

  return (
    <GestureDetector gesture={pan}>
      <View style={{ width, height }}>
        <Canvas style={{ position: 'absolute', left: -M, top: -M, width: width + 2 * M, height: view + 2 * M }}>
          <Picture picture={picture} />
        </Canvas>
        {held ? (
          <Canvas
            pointerEvents="none"
            style={{
              position: 'absolute',
              zIndex: LIFTED,
              left: -M,
              top: -M,
              width: width + 2 * M,
              height: view + 2 * M,
            }}
          >
            <Picture picture={lifted} />
          </Canvas>
        ) : null}
        {options.text ? specs.map((s) => <Content key={s.id} spec={s} theme={theme} index={index} />) : null}
      </View>
    </GestureDetector>
  );
}

export default function App() {
  const { width } = useWindowDimensions();
  const [ready] = useFonts({ InterTight_500Medium });
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    Linking.getInitialURL().then((u) => setUrl(u ?? null));
    const sub = Linking.addEventListener('url', (e) => setUrl(e.url));
    return () => sub.remove();
  }, []);
  if (!ready) return null;
  const options = read(url);
  const pad = Math.max(16, width * 0.05);
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: themes[options.theme]!.ground }}>
      <ScrollView contentContainerStyle={{ paddingVertical: 64, paddingHorizontal: pad }}>
        <Wall key={url ?? ''} options={options} width={width - 2 * pad} />
      </ScrollView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  tile: { position: 'absolute', left: 0, top: 0 },
  big: { fontFamily: 'InterTight_500Medium', fontSize: 64, lineHeight: 66, letterSpacing: -4 },
  label: { fontFamily: 'InterTight_500Medium', fontSize: 17, lineHeight: 22 },
});
